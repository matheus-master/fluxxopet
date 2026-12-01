// Tela Gravações do /gestao: os vídeos a gravar de cada semana e o banco de ganchos em teste, no D1.
// Protegido por JWT (middleware de /api). Estrutura em migrations/0018_gravacoes.sql.
//
// GET    /api/gravacoes → { ok, ganchos: [...], itens: [...] }
// PUT    /api/gravacoes { gancho: { id?, texto, etapa, linha, status, nota } } → cria (sem id: próximo G#) ou atualiza
// PUT    /api/gravacoes { item: { id?, semana, tipo, ... } } → cria (sem id) ou atualiza só os campos enviados
// DELETE /api/gravacoes?item=ID  ou  ?gancho=G1
//
// item.tipo: 'video' (os vídeos da semana) ou 'anuncio' (vídeo-anúncio da página de cadastro)
// item.etapa: 'topo' | 'meio' | 'fundo';  item.status: 'roteiro' | 'gravado' | 'publicado'
// gancho.status: 'testar' | 'testando' | 'validou' | 'nao'. O painel cruza o gancho com os anúncios
// do Meta que têm a etiqueta [G1] no nome.
// item.post_id: id do post do Instagram em que o vídeo foi publicado (migration 0019). O painel sugere pelo
// texto do gancho na legenda e o dono confirma; '' = ainda não ligado.

const ETAPAS = ['topo', 'meio', 'fundo'];
const TIPOS = ['video', 'anuncio'];
const ST_ITEM = ['roteiro', 'gravado', 'publicado'];
const ST_GANCHO = ['testar', 'testando', 'validou', 'nao'];
const SEMANA = /^\d{4}-\d{2}-\d{2}$/;
const GID = /^G\d{1,4}$/;
// campo → tamanho máximo
const TXT_ITEM = { titulo: 140, linha: 60, formato: 80, onde: 80, gancho: 8, roteiro: 4000, cta: 300, obs: 600, post_id: 40 };

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ ok: false, error: 'Banco indisponível' }, 500);
  await ensureTables(env.DB);
  const [g, i] = await Promise.all([
    env.DB.prepare('SELECT id, texto, etapa, linha, status, nota, updated_at FROM ganchos ORDER BY CAST(SUBSTR(id, 2) AS INTEGER)').all(),
    env.DB.prepare('SELECT * FROM gravacoes ORDER BY semana, tipo, ordem, id').all(),
  ]);
  // geradoEm: o painel só redesenha uma fonte quando ele muda
  return json({ ok: true, geradoEm: new Date().toISOString(), ganchos: g.results || [], itens: i.results || [] });
}

export async function onRequestPut({ env, request }) {
  if (!env.DB) return json({ ok: false, error: 'Banco indisponível' }, 500);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'JSON inválido' }, 400); }
  await ensureTables(env.DB);
  if (body && body.gancho) return salvarGancho(env.DB, body.gancho);
  if (body && body.item) return salvarItem(env.DB, body.item);
  return json({ ok: false, error: 'Mande um gancho ou um item' }, 400);
}

export async function onRequestDelete({ env, request }) {
  if (!env.DB) return json({ ok: false, error: 'Banco indisponível' }, 500);
  const u = new URL(request.url), item = u.searchParams.get('item'), gancho = u.searchParams.get('gancho');
  await ensureTables(env.DB);
  if (item && /^\d+$/.test(item)) { await env.DB.prepare('DELETE FROM gravacoes WHERE id = ?').bind(+item).run(); return json({ ok: true }); }
  if (gancho && GID.test(gancho)) { await env.DB.prepare('DELETE FROM ganchos WHERE id = ?').bind(gancho).run(); return json({ ok: true }); }
  return json({ ok: false, error: 'Diga qual item ou gancho apagar' }, 400);
}

async function salvarGancho(db, g) {
  const texto = txt(g.texto, 300);
  if (!texto) return json({ ok: false, error: 'Escreva o gancho' }, 400);
  const etapa = ETAPAS.includes(g.etapa) ? g.etapa : 'fundo';
  const status = ST_GANCHO.includes(g.status) ? g.status : 'testar';
  let id = g.id ? String(g.id) : '';
  if (id && !GID.test(id)) return json({ ok: false, error: 'Código do gancho inválido' }, 400);
  if (!id) {
    const r = await db.prepare('SELECT MAX(CAST(SUBSTR(id, 2) AS INTEGER)) AS n FROM ganchos').first();
    id = 'G' + (((r && r.n) || 0) + 1);
  }
  await db.prepare(
    "INSERT INTO ganchos (id, texto, etapa, linha, status, nota, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now')) " +
    'ON CONFLICT(id) DO UPDATE SET texto = excluded.texto, etapa = excluded.etapa, linha = excluded.linha, status = excluded.status, nota = excluded.nota, updated_at = excluded.updated_at'
  ).bind(id, texto, etapa, txt(g.linha, 60), status, txt(g.nota, 600)).run();
  return json({ ok: true, id });
}

async function salvarItem(db, it) {
  const v = {};
  for (const k of Object.keys(TXT_ITEM)) if (it[k] !== undefined) v[k] = txt(it[k], TXT_ITEM[k]);
  if (it.semana !== undefined) { if (!SEMANA.test(String(it.semana))) return json({ ok: false, error: 'Semana inválida' }, 400); v.semana = String(it.semana); }
  if (it.tipo !== undefined) { if (!TIPOS.includes(it.tipo)) return json({ ok: false, error: 'Tipo inválido' }, 400); v.tipo = it.tipo; }
  if (it.etapa !== undefined) { if (!ETAPAS.includes(it.etapa)) return json({ ok: false, error: 'Etapa do funil inválida' }, 400); v.etapa = it.etapa; }
  if (it.status !== undefined) { if (!ST_ITEM.includes(it.status)) return json({ ok: false, error: 'Status inválido' }, 400); v.status = it.status; }
  if (it.ordem !== undefined) { const n = Number(it.ordem); if (!Number.isInteger(n) || n < 0 || n > 999) return json({ ok: false, error: 'Ordem inválida' }, 400); v.ordem = n; }
  if (v.gancho && !GID.test(v.gancho)) return json({ ok: false, error: 'Gancho deve ser um código como G1' }, 400);
  if (v.post_id && !/^\d+$/.test(v.post_id)) return json({ ok: false, error: 'Post do Instagram inválido' }, 400);

  if (it.id != null) {
    const id = Number(it.id);
    if (!Number.isInteger(id)) return json({ ok: false, error: 'Item inválido' }, 400);
    const ks = Object.keys(v);
    if (!ks.length) return json({ ok: false, error: 'Nada para salvar' }, 400);
    if (v.titulo === '') return json({ ok: false, error: 'O vídeo precisa de um título' }, 400);
    const r = await db.prepare('UPDATE gravacoes SET ' + ks.map(k => k + ' = ?').join(', ') + ", updated_at = datetime('now') WHERE id = ?")
      .bind(...ks.map(k => v[k]), id).run();
    if (!r.meta || !r.meta.changes) return json({ ok: false, error: 'Item não encontrado' }, 404);
    return json({ ok: true, id });
  }
  if (!v.titulo) return json({ ok: false, error: 'O vídeo precisa de um título' }, 400);
  if (!v.semana) return json({ ok: false, error: 'Diga a semana do vídeo' }, 400);
  const row = Object.assign({ tipo: 'video', etapa: 'fundo', status: 'roteiro', ordem: 0 }, v);
  const ks = Object.keys(row);
  const r = await db.prepare('INSERT INTO gravacoes (' + ks.join(', ') + ') VALUES (' + ks.map(() => '?').join(', ') + ')').bind(...ks.map(k => row[k])).run();
  return json({ ok: true, id: r.meta && r.meta.last_row_id });
}

function txt(s, max) { return s == null ? '' : String(s).replace(/\r\n/g, '\n').trim().slice(0, max); }

// mesma estrutura de migrations/0018_gravacoes.sql e 0019_gravacoes_post.sql
let colunaPost = false;
async function ensureTables(db) {
  await criarTabelas(db);
  if (colunaPost) return;
  const cols = await db.prepare('PRAGMA table_info(gravacoes)').all();
  if (!(cols.results || []).some(c => c.name === 'post_id')) await db.prepare("ALTER TABLE gravacoes ADD COLUMN post_id TEXT DEFAULT ''").run();
  colunaPost = true;
}
async function criarTabelas(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS ganchos (id TEXT PRIMARY KEY, texto TEXT NOT NULL, etapa TEXT NOT NULL DEFAULT 'fundo', linha TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'testar', nota TEXT DEFAULT '', updated_at TEXT DEFAULT (datetime('now')))"),
    db.prepare("CREATE TABLE IF NOT EXISTS gravacoes (id INTEGER PRIMARY KEY AUTOINCREMENT, semana TEXT NOT NULL, tipo TEXT NOT NULL DEFAULT 'video', ordem INTEGER NOT NULL DEFAULT 0, titulo TEXT NOT NULL, etapa TEXT NOT NULL DEFAULT 'fundo', linha TEXT DEFAULT '', formato TEXT DEFAULT '', onde TEXT DEFAULT '', gancho TEXT DEFAULT '', roteiro TEXT DEFAULT '', cta TEXT DEFAULT '', obs TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'roteiro', updated_at TEXT DEFAULT (datetime('now')))"),
  ]);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
