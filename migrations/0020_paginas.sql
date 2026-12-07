-- Páginas internas servidas pelo painel com login (hoje só o dossiê de conteúdo, em /dossie).
-- O HTML é gravado direto no D1 e não passa pelo repositório.
CREATE TABLE IF NOT EXISTS paginas (
  slug       TEXT PRIMARY KEY,
  html       TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
