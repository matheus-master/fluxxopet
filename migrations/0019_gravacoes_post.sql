-- Aba Gravações, fase 1 do ciclo (Planejado × Feito): o post do Instagram em que cada vídeo foi publicado.
-- O painel sugere o post pelo texto do gancho na legenda e o dono confirma. functions/api/gravacoes.js
-- acrescenta a coluna sozinho se faltar.
ALTER TABLE gravacoes ADD COLUMN post_id TEXT DEFAULT '';
