-- Tela Gravações do /gestao (functions/api/gravacoes.js cria as tabelas se faltarem).

-- Banco de ganchos em teste. id = 'G1', 'G2'... e vai no nome do anúncio no Meta como [G1],
-- para o painel cruzar o gancho com hook, hold e custo.
CREATE TABLE IF NOT EXISTS ganchos (
  id         TEXT PRIMARY KEY,
  texto      TEXT NOT NULL,
  etapa      TEXT NOT NULL DEFAULT 'fundo',    -- topo | meio | fundo
  linha      TEXT DEFAULT '',                  -- ex.: Sangramento, Justificativa de fracasso, Bastidor (prova)
  status     TEXT NOT NULL DEFAULT 'testar',   -- testar | testando | validou | nao
  nota       TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Vídeos a gravar. tipo 'video' = os da semana (meta: 3); 'anuncio' = vídeo-anúncio da página de cadastro.
CREATE TABLE IF NOT EXISTS gravacoes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  semana     TEXT NOT NULL,                    -- segunda-feira da semana, 'AAAA-MM-DD'
  tipo       TEXT NOT NULL DEFAULT 'video',    -- video | anuncio
  ordem      INTEGER NOT NULL DEFAULT 0,
  titulo     TEXT NOT NULL,
  etapa      TEXT NOT NULL DEFAULT 'fundo',    -- topo | meio | fundo
  linha      TEXT DEFAULT '',
  formato    TEXT DEFAULT '',
  onde       TEXT DEFAULT '',
  gancho     TEXT DEFAULT '',                  -- código do gancho (G1)
  roteiro    TEXT DEFAULT '',
  cta        TEXT DEFAULT '',
  obs        TEXT DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'roteiro',  -- roteiro | gravado | publicado
  updated_at TEXT DEFAULT (datetime('now'))
);
