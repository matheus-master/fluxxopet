// Detalhe dos anúncios do Meta para a aba Tráfego do /painel: públicos (conjuntos), anúncios, idade, gênero e
// lugar onde aparece. Protegido por JWT (middleware de /api). Só leitura no Meta (GET).
//
// GET /api/meta-detalhe?since&until&prevSince&prevUntil (AAAA-MM-DD)[&fresh=1]
//   → { ok, since, until, geradoEm,
//       campanhas: { id: { nome, tipo: leads|seguidores|outros, ligada, dia } },
//       conjuntos: [{ id, nome, campanha, ligado, dia, desde, agora, antes }],
//       anuncios:  [{ id, nome, conjunto, campanha, ligado, img, post, agora, antes }],
//       idade, genero, lugar: [{ k, gasto, impr, cliques, lpv, leads }] (só campanhas de cadastro, período atual) }
//   agora/antes = { gasto, impr, alcance, freq, cliques, lpv, leads, v3s, p75 } ou null; dia = orçamento por dia em reais (null = sem)
//   Conjuntos: os que gastaram em um dos dois períodos e os que estão ligados.
//   leads aqui é a conta do Meta; a página usa os leads do site (/api/gestao-leads) sempre que dá.

import { comCache } from './ac-vendas.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const LEAD_OBJECTIVES = ['OUTCOME_LEADS', 'LEAD_GENERATION'];
const LEAD_ACTIONS = ['lead', 'offsite_conversion.fb_pixel_lead'];

export async function onRequestGet({ request, env, waitUntil }) {
  const token = env.META_ADS_TOKEN, acct = env.META_ADS_ACCOUNT_ID || '4038372153047790';
  if (!token) return json({ ok: false, error: 'META_ADS_TOKEN não configurado' }, 500);
  const u = new URL(request.url), p = ['since', 'until', 'prevSince', 'prevUntil'].map(k => u.searchParams.get(k) || '');
  if (p.some(d => !YMD.test(d)) || p[0] > p[1] || p[2] > p[3]) return json({ ok: false, error: 'Período inválido' }, 400);
  return comCache({ waitUntil, chave: u.origin + '/__cache/meta-detalhe?v=1&p=' + p.join('_'),
    fresh: u.searchParams.get('fresh') === '1', gerar: () => montar(token, acct, p) });
}

async function montar(token, acct, [since, until, prevSince, prevUntil]) {
  const act = `${GRAPH}/act_${acct}`;
  const BASE = 'spend,impressions,reach,frequency,inline_link_clicks,actions';
  const faixa = (s, u) => '&time_range=' + enc({ since: s, until: u });
  const ins = (nivel, campos, s, u) => lista(`${act}/insights?level=${nivel}&fields=${campos}${faixa(s, u)}&limit=300&access_token=${token}`);
  const CJ = 'campaign_id,adset_id,adset_name,' + BASE;
  const AN = 'campaign_id,adset_id,ad_id,ad_name,video_p75_watched_actions,' + BASE;
  const soLeads = '&filtering=' + enc([{ field: 'objective', operator: 'IN', value: LEAD_OBJECTIVES }]);
  const quebra = b => lista(`${act}/insights?level=account&fields=spend,impressions,inline_link_clicks,actions&breakdowns=${b}${faixa(since, until)}${soLeads}&limit=200&access_token=${token}`)
    .catch(() => []);

  const [cj, cjA, an, anA, camps, ligados, idade, genero, lugar] = await Promise.all([
    ins('adset', CJ, since, until), ins('adset', CJ, prevSince, prevUntil),
    ins('ad', AN, since, until), ins('ad', AN, prevSince, prevUntil),
    lista(`${act}/campaigns?fields=name,objective,effective_status,daily_budget&limit=200&access_token=${token}`),
    lista(`${act}/adsets?fields=name,campaign_id,effective_status,daily_budget,optimization_goal,start_time&effective_status=${enc(['ACTIVE'])}&limit=200&access_token=${token}`),
    quebra('age'), quebra('gender'), quebra('publisher_platform,platform_position'),
  ]);

  // dados dos conjuntos que gastaram e já foram desligados (os ligados já vieram na lista)
  const infoCj = {};
  ligados.forEach(x => { infoCj[x.id] = x; });
  const faltam = [...new Set([...cj, ...cjA].map(r => r.adset_id))].filter(id => !infoCj[id]);
  const infoAn = {}, idsAn = [...new Set([...an, ...anA].map(r => r.ad_id))];
  const porId = async (ids, campos, destino) => {
    for (let i = 0; i < ids.length; i += 50) {
      const r = await pedir(`${GRAPH}/?ids=${ids.slice(i, i + 50).join(',')}&fields=${campos}&access_token=${token}`);
      if (!r.error) Object.assign(destino, r);
    }
  };
  await Promise.all([
    porId(faltam, 'name,campaign_id,effective_status,daily_budget,optimization_goal,start_time', infoCj),
    porId(idsAn, 'effective_status,creative.thumbnail_width(480).thumbnail_height(480)%7Bthumbnail_url,effective_object_story_id%7D', infoAn),
  ]);

  const perfil = new Set(Object.values(infoCj).filter(x => x.optimization_goal === 'PROFILE_VISIT').map(x => x.campaign_id));
  const campanhas = {};
  camps.forEach(c => { campanhas[c.id] = { nome: c.name, ligada: c.effective_status === 'ACTIVE', dia: reais(c.daily_budget),
    tipo: LEAD_OBJECTIVES.includes(c.objective) ? 'leads' : perfil.has(c.id) ? 'seguidores' : 'outros' }; });

  const junta = (agora, antes, chave) => {
    const m = new Map();
    agora.forEach(r => m.set(r[chave], { r, agora: medir(r), antes: null }));
    antes.forEach(r => { const x = m.get(r[chave]); if (x) x.antes = medir(r); else m.set(r[chave], { r, agora: null, antes: medir(r) }); });
    return m;
  };
  const mc = junta(cj, cjA, 'adset_id');
  ligados.forEach(x => { if (!mc.has(x.id)) mc.set(x.id, { r: { adset_name: x.name, campaign_id: x.campaign_id }, agora: null, antes: null }); });
  const conjuntos = [...mc].map(([id, x]) => { const i = infoCj[id] || {}; return { id, nome: x.r.adset_name || i.name || '', campanha: x.r.campaign_id,
    ligado: i.effective_status === 'ACTIVE', dia: reais(i.daily_budget), desde: (i.start_time || '').slice(0, 10) || null, agora: x.agora, antes: x.antes }; });
  const anuncios = [...junta(an, anA, 'ad_id')].map(([id, x]) => { const i = infoAn[id] || {}, c = i.creative || {}; return { id, nome: x.r.ad_name || '', conjunto: x.r.adset_id, campanha: x.r.campaign_id,
    ligado: i.effective_status === 'ACTIVE', img: c.thumbnail_url || null, post: c.effective_object_story_id || null, agora: x.agora, antes: x.antes }; });
  // só as campanhas que aparecem em algum conjunto
  const usadas = new Set(conjuntos.map(c => c.campanha));
  Object.keys(campanhas).forEach(id => { if (!usadas.has(id)) delete campanhas[id]; });

  const q = (linhas, k) => linhas.map(r => { const m = medir(r); return { k: k(r), gasto: m.gasto, impr: m.impr, cliques: m.cliques, lpv: m.lpv, leads: m.leads }; })
    .filter(x => x.gasto >= 1).sort((a, b) => b.gasto - a.gasto);
  return { ok: true, since, until, prevSince, prevUntil, geradoEm: new Date().toISOString(), campanhas,
    conjuntos: conjuntos.sort((a, b) => ((b.agora || {}).gasto || 0) - ((a.agora || {}).gasto || 0)),
    anuncios: anuncios.sort((a, b) => ((b.agora || {}).gasto || 0) - ((a.agora || {}).gasto || 0)),
    idade: q(idade, r => r.age), genero: q(genero, r => r.gender), lugar: q(lugar, r => r.publisher_platform + '/' + r.platform_position) };
}

function medir(r) {
  return { gasto: num(r.spend), impr: num(r.impressions), alcance: num(r.reach), freq: num(r.frequency), cliques: num(r.inline_link_clicks),
    lpv: acao(r.actions, 'landing_page_view'), leads: LEAD_ACTIONS.map(k => acao(r.actions, k)).find(Boolean) || 0,
    v3s: acao(r.actions, 'video_view'), p75: acao(r.video_p75_watched_actions, 'video_view') };
}
function acao(l, tipo) { const a = (l || []).find(x => x.action_type === tipo); return a ? num(a.value) : 0; }
function num(v) { return parseFloat(v || 0) || 0; }
function reais(v) { return v ? num(v) / 100 : null; }
function enc(o) { return encodeURIComponent(JSON.stringify(o)); }
async function pedir(url) {
  try { return await (await fetch(url)).json(); } catch (e) { return { error: { message: 'sem resposta do Meta' } }; }
}
async function lista(url) {
  const data = [];
  for (let next = url, i = 0; next && i < 10; i++) {
    const r = await pedir(next);
    if (r.error) throw new Error(r.error.message || 'erro do Meta');
    data.push(...(r.data || []));
    next = r.paging && r.paging.next;
  }
  return data;
}
function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
