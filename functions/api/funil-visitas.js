// Funil das páginas de captura (`/` antiga e /analise) por visitante, para a aba Funil do /painel. Só contagens e ids de lead: sem dados pessoais.
// Protegido por JWT (middleware de /api).
//
// GET /api/funil-visitas?desde=AAAA-MM-DD → { ok, desde, dias, leads, contatos, cadastros }
//   dias  [{ d, c, visita, inicio, etapa1, dados, lead, wa }]
//           cada visitante conta uma vez, no dia (Brasília) em que chegou à página. Assim as etapas são
//           sempre das mesmas pessoas e uma taxa nunca passa de 100%.
//           etapa1 = nome e e-mail; o formulário de um passo só da `/` conta ao preencher os dados
//           a `/` só conta até 09/11, quando os anúncios passaram para a /analise
//           c = utm_campaign (id da campanha do Meta); wa = tocou no WhatsApp (obrigado ou resultado)
//   leads [{ d, c, id, ids, wa }]
//           ids = outros cadastros da mesma pessoa (e-mail ou WhatsApp iguais): o /api/ac-funil liga o
//           negócio ao primeiro cadastro, então a tela precisa de todos para achar a reunião.
//   contatos  [{ d, c, n }] quem deixou nome, e-mail e WhatsApp (evento Lead, 1 por visitante). Existe desde
//           junho e não muda quando um lead é apagado no /admin, por isso serve para a média longa.
//   cadastros [{ d, c, id, ids }] leads salvos, no dia do cadastro

const VIS = `WITH v AS (
  SELECT f.sid, f.pagina AS p, date(MIN(f.created_at), '-3 hours') AS d,
         MAX(f.etapa = 'visita') AS visita, MAX(f.etapa = 'inicio') AS inicio, MAX(f.etapa IN ('etapa1', 'dados')) AS etapa1,
         MAX(f.etapa = 'dados') AS dados, MAX(f.etapa = 'lead') AS lead,
         MAX(f.etapa IN ('wa_obrigado', 'wa_resultado')) AS wa
    FROM funil_etapas f WHERE f.pagina = 'analise' OR (f.pagina = 'atual' AND f.created_at < '2026-11-10 03:00:00') GROUP BY f.sid, f.pagina),
 x AS (SELECT v.*, COALESCE(s.utm_campaign, '') AS c FROM v LEFT JOIN sessions s ON s.sid = v.sid WHERE v.d >= ?)`;

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'Banco indisponível' }, 500);
  const desde = new URL(request.url).searchParams.get('desde') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde)) return json({ ok: false, error: 'desde inválido' }, 400);
  try {
    const [dias, leads, contatos, cadastros] = await Promise.all([
      env.DB.prepare(`${VIS} SELECT d, c, SUM(visita) AS visita, SUM(inicio) AS inicio, SUM(etapa1) AS etapa1,
        SUM(dados) AS dados, SUM(lead) AS lead, SUM(wa) AS wa FROM x GROUP BY 1, 2 ORDER BY 1`).bind(desde).all(),
      env.DB.prepare(`${VIS} SELECT x.d, x.c, l.id, x.wa,
        (SELECT group_concat(o.id) FROM leads o WHERE o.id != l.id AND ((l.email != '' AND lower(o.email) = lower(l.email))
          OR (l.whatsapp != '' AND o.whatsapp = l.whatsapp))) AS ids
        FROM x JOIN leads l ON l.session_id = x.sid AND (CASE WHEN l.pagina = '/analise' THEN 'analise' ELSE 'atual' END) = x.p ORDER BY l.id`).bind(desde).all(),
      env.DB.prepare(`SELECT d, c, COUNT(*) AS n FROM (SELECT date(MIN(e.created_at), '-3 hours') AS d, s.utm_campaign AS c
        FROM events e JOIN sessions s ON s.sid = e.session_id WHERE e.event_name = 'Lead' AND s.utm_campaign != '' GROUP BY e.session_id)
        WHERE d >= ? GROUP BY 1, 2 ORDER BY 1`).bind(desde).all(),
      env.DB.prepare(`SELECT date(l.created_at, '-3 hours') AS d, s.utm_campaign AS c, l.id,
        (SELECT group_concat(o.id) FROM leads o WHERE o.id != l.id AND ((l.email != '' AND lower(o.email) = lower(l.email))
          OR (l.whatsapp != '' AND o.whatsapp = l.whatsapp))) AS ids
        FROM leads l JOIN sessions s ON s.sid = l.session_id
        WHERE s.utm_campaign != '' AND date(l.created_at, '-3 hours') >= ? ORDER BY l.id`).bind(desde).all(),
    ]);
    const ids = r => (r.results || []).map(l => ({ ...l, ids: l.ids ? String(l.ids).split(',').map(Number) : [] }));
    return json({ ok: true, desde, dias: dias.results || [], leads: ids(leads), contatos: contatos.results || [], cadastros: ids(cadastros) });
  } catch (e) {
    return json({ ok: false, error: e.message || String(e) }, 500);
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
