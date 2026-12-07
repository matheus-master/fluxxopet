// Dossiê de conteúdo (/dossie). Protegido por JWT (middleware de /api).
// O HTML fica no D1 (tabela paginas, migration 0020), fora deste repositório, que é público.
//
// GET /api/dossie → o HTML completo do dossiê

export async function onRequestGet({ env }) {
  if (!env.DB) return new Response('Banco indisponível', { status: 500 });
  let row = null;
  try { row = await env.DB.prepare('SELECT html FROM paginas WHERE slug = ?').bind('dossie').first(); } catch {}
  if (!row) return new Response('Dossiê não encontrado', { status: 404 });
  return new Response(row.html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
