# CLAUDE.md — Fluxxo Pet Captura de Leads

## Cloudflare
- Conta: `Contato@fluxxopet.com.br's Account` (account_id `f16ea8ca4078c392b4d2474aee275842`)
- **Projeto de produção:** `fluxxopet` (Pages **conectado ao GitHub** — auto-deploy).
- **Deploy:** automático a cada `git push origin main` (NÃO usar mais `wrangler pages deploy`).
- Banco D1: `fluxxo-pet-tracking` (id `b1dfad2f-6637-43ea-bfb9-8289f4405466`) — binding `DB`
  vem do `wrangler.toml`, aplicado no build do git automaticamente.
- Perfil cf p/ comandos manuais (d1, secrets): `cf-on fluxxo-pet-novo` … `cf-off`.

> Migrado em 2026-06-11: conta antiga (`e4a039cf…`) → conta nova acima; git antigo
> (`matheusercolani/fluxxo-pet`) → novo (`matheus-master/fluxxopet`, remote `origin`;
> o antigo ficou como remote `backup-ercolani`).
> O projeto direct-upload `fluxxo-pet` (`fluxxo-pet-288.pages.dev`) criado durante a
> migração é redundante e pode ser apagado.

## Projeto
- Repositório GitHub: https://github.com/matheus-master/fluxxopet
- Hospedagem: Cloudflare Pages (projeto `fluxxopet`, git-connected)
- URL Pages: https://fluxxopet.pages.dev
- **Domínio de produção:** https://diagnostico.fluxxopet.com.br (custom domain do Pages;
  CNAME `diagnostico` -> `fluxxopet.pages.dev`, proxied).
- Zona Cloudflare `fluxxopet.com.br` (id `14bec166115f98ea5c3ac266ccfbb362`). O apex e o `www`
  continuam apontando pro site/e-mail da Hostinger — NÃO mexer.
- DKIM do ActiveCampaign (`acdkim1/acdkim2._domainkey`) ajustado para DNS-only (proxy off)
  para a autenticação de envio funcionar.

## Rotas — DOIS funis separados, não misturar
**Funil do META** (pixel `fbq` 1338198531534558, zero Google Ads):

| Rota | Arquivo | O que é |
|---|---|---|
| `/` | `index.html` | Quiz de diagnóstico — **é o link do bot e dos anúncios do Meta** |
| `/obrigado` | `obrigado.html` | Obrigado do quiz |
| `/resultado` | `resultado.html` | Resultado do simulador |
| `/novo` | `novo.html` | Quiz com o **layout novo** (escuro, qualificação em 3 passos), link alternativo para teste — `noindex`, mesmo pixel e mesma `/api/submit`; leads saem com `source_url` …/novo |
| `/analise` | `analise.html` | **Página nova** (2026-11-09, modelo `../fluxxo-pet-analise.html`): landing "quanto do seu lucro vai embora em imposto" com o **formulário antigo da raiz** (2 passos → faturamento → simulador → `/resultado`). Ver "Página /analise" abaixo |

### Página `/analise` (`analise.html`)
- Gerada do modelo do dono por `build-analise.cjs` (rascunho da sessão): o visual e os textos são os do
  modelo; as 9 imagens que vinham em base64 viraram arquivos em `img/analise/` (HTML de 1,1 MB → 44 KB; a Lunna
  repetida é um arquivo só). Para mudar o visual, edite `analise.html` direto.
- **Formulário = o antigo da raiz `/`** (pedido do dono em 2026-11-09; a análise de 5 perguntas do modelo saiu):
  card "Diagnóstico Gratuito" com o form em 2 passos (nome e e-mail → WhatsApp com máscara e
  pet shop), janela do faturamento (R$50 mil … Mais de R$200 mil; **sem a faixa de 30 mil**, a pedido do dono), confirmação e **simulador** → `/resultado`.
  Mesma lógica e mesmos textos do `index.html`, no visual da `/analise` (classes `fp-*`, janela `.ov/.md`).
  **Desde 2026-11-27 o formulário já aparece aberto** (pedido do dono: "deixar apenas o forms direto sem o
  botão"): saiu o botão "Quero meu diagnóstico" (`#revealBtn`) e o `form_reveal` do GA4. A etapa `inicio`
  ("começou o formulário") passou a ser só o foco num campo — antes contava também o clique no botão, então
  a taxa de "começaram" antes e depois de 27/11 não é comparável.
  Os links "Fazer análise grátis" (topo) e o CTA do fim (`#diagnostico`) levam ao card e, no computador, põem o
  cursor no campo (`focarForm`). Os 2 itens do hero
  que falavam da análise viraram "Leva menos de 30 segundos…" e "Simulação do seu imposto na hora".
- Funil do Meta: mesmo pixel `1338198531534558` + GA4 + `/tracker` (CAPI) do `/`. Mesmos eventos da raiz:
  PageView; **Lead** ao passar do WhatsApp e pet shop; faixa (Lead50k…Lead200kMais) ao escolher o faturamento;
  ViewContent no `/resultado`. GA4: `form_step_1`.
- Lead na `/api/submit` ao escolher o faturamento: nome, e-mail, WhatsApp, pet shop, faturamento e
  **`pagina: '/analise'`** (identificador no CRM); o simulador completa o lead pelo `id`. Com e-mail → ActiveCampaign.
- Etapas no D1 (`/api/etapa`, página `analise`): visita, inicio, etapa1, dados, lead, simulador; ao salvar o
  lead a página grava `fx_pag = '/analise'` e o `/resultado` conta resultado e wa_resultado no funil dela.
- Rodapé sem CNPJ/política (eram campos em branco do modelo). Preencher quando o dono passar os dados.

**Funil do GOOGLE** (gtag `AW-18311780308` + GA4, zero pixel do Meta):

| Rota | Arquivo | O que é |
|---|---|---|
| `/lp` | `lp.html` | LP dos anúncios do Google Ads |
| `/lp-obrigado` | `lp-obrigado.html` | Obrigado da LP + botão do WhatsApp |

| `/admin` | `admin.html` | Painel admin (comum aos dois) |

> ⚠️ **A raiz `/` pertence ao Meta.** Em 2026-08-06 a LP do Google ocupou a raiz por
> algumas horas e o quiz foi pra `/diagnostico` — foi revertido no mesmo dia, porque
> os anúncios do Meta e o bot apontam para a raiz. `/diagnostico` ficou como 301 → `/`.
> Ao mexer numa LP, conferir em qual funil ela está: `grep -c 'fbq(' arquivo.html`.

## LP do Google Ads (`lp.html` → `/lp`)
- **O formulário fica na primeira dobra**, dentro do hero (`<form id="form" class="form-card">`),
  ao lado da headline no desktop e logo abaixo dela no mobile.
  Campos: nome, WhatsApp (com máscara), e-mail, pet shop, faturamento mensal.
- Os CTAs do meio/fim da página rolam de volta para `#form`.
- Submit → `POST /api/submit` (grava em D1 + sincroniza ActiveCampaign) → redireciona
  para `/lp-obrigado` (`lp-obrigado.html`), que tem o botão do WhatsApp.
- Número do WhatsApp: `5571982346881` (fica em `WA_NUMBER` no `lp-obrigado.html`).
- O `lead_data` do `sessionStorage` alimenta a saudação e a mensagem pré-preenchida do zap.

## Rastreamento Google (Ads `AW-18311780308` + GA4 `G-3L4M9LVX7W`)
| Evento | Onde dispara | Destino |
|---|---|---|
| `form_start` | primeiro foco em qualquer campo | GA4 |
| `form_error` | validação barra o envio (param `campos` diz quais) | GA4 |
| `form_api_error` | `/api/submit` falhou (≠ desistência do usuário) | GA4 |
| `conversion` | load da `/lp-obrigado` | **Google Ads** — ação "Lead" |
| `generate_lead` | load da `/lp-obrigado` (param `faturamento`) | GA4 |
| `contato_whatsapp` | clique no botão do zap da `/lp-obrigado` | GA4 |

- Os eventos de GA4 usam `send_to: G-3L4M9LVX7W` explícito, pra não jogar evento
  não-conversão dentro do Google Ads.
- **A conversão do Ads dispara na `/lp-obrigado`**, não no clique do botão.
  Dedupe por e-mail no `sessionStorage` (recarregar a página não conta de novo).
- Ação em uso: **"Lead"** — `AW-18311780308/ImNoCNC7od0cENSv3ptE`
  (começa com **I maiúsculo**, não `l` nem `1`).
  Substituiu `Jg8ECMyt7tQcENSv3ptE` (a ação antiga de "clique no botão do WhatsApp")
  em 2026-08-06. As duas na mesma página fariam cada lead contar 2 conversões.
  A antiga só parou de disparar — o histórico dela segue intacto no relatório.
- **Conversões aprimoradas:** a `/lp-obrigado` faz `gtag('set','user_data', …)` com
  e-mail, telefone em E.164 (`+55` + DDD) e nome, **antes** do `config`/`conversion`.
  O gtag aplica SHA-256 sozinho — nada sai em texto puro. Telefone com tamanho
  inválido é omitido em vez de enviado torto.
  ⚠️ Só passa a valer depois de ligar **"Conversões aprimoradas para leads"** na ação
  de conversão dentro do Google Ads — é passo de UI, não dá pra fazer por código.
- `value: 0` no `generate_lead`: se um dia quiser lances por valor, é aqui que entra
  o valor do lead por faixa de faturamento.
- `gclid`/`utm_*` já são gravados pelo `functions/_middleware.js` na tabela `sessions`,
  e o lead referencia a sessão por `session_id` — dá pra fazer importação de conversão
  offline no Ads a partir disso.

## Dashboard de Tráfego (`/trafego` → `trafego.html`)
- As abas ficam num **menu flutuante fixo no rodapé da tela** (`<nav class="views" id="views">`, fora do
  `.frame`, que tem folga embaixo para ele; no celular vira barra de abas com ícone em cima do nome).
- Painel com 7 abas (`#saude`, `#geral`, `#leads`, `#seguidores`, `#funil`, `#pagina`, `#comercial`). Períodos em
  **Mês = mês atual** (dia 1 até hoje, comparado com o mesmo trecho do mês anterior);
  o resto é **janela móvel** (Semana = 7 dias, Trimestre = 90, Semestre = 180, Ano = 365)
  + Personalizado, comparado com a janela anterior do mesmo tamanho. A lista "Escolher mês"
  mostra os meses de 2026 (janeiro até o atual, `ANO_LISTA`) e compara com o mês anterior inteiro.
  Mesmo login do `/admin` (JWT em `sessionStorage.vt_token`).
- API única: `functions/api/meta-trafego.js` (insights por campanha/dia; o
  agrupamento por semana/mês/... é feito na página).
- Classificação **fixa** das campanhas (não depende do nome):
  Leads = objetivo `OUTCOME_LEADS`; Seguidores = conjunto otimizado para
  `PROFILE_VISIT`; resto = Outros. Geral = conta inteira.
- Leads = ação `lead` atribuída pelo Meta (evento Lead do pixel), não o total do CRM.
- Visitas ao perfil = `link_click` das campanhas de seguidores.
- **Funil de tráfego** (`#funil`, só campanhas de leads): impressões → `link_click` →
  `landing_page_view` → leads. CTR = cliques ÷ impressões; connect rate =
  visualizações ÷ cliques; conversão = leads ÷ visualizações. Variações de taxa em
  **p.p.**. Connect rate diário pode passar de 100% (o Meta atribui a visualização
  à data do clique, recarregamentos etc.) — é dado do Meta, não bug.
- **Etapas do cadastro na página** (card na aba Funil): contagem do próprio site, por
  página (`/` = atual, `/analise` = analise, `/novo` = layout novo), visitantes únicos (`_krob_sid`).
  `FP_ETAPAS[].so` = lista de páginas onde a etapa existe.
  - As páginas chamam `etapa('...')` → `POST /api/etapa` (pública, no SKIP_AUTH; só grava
    na tabela `funil_etapas` do D1, **não** vai ao pixel nem ao GA4; robôs e
    `navigator.webdriver` ficam de fora; cada etapa 1× por visitante).
  - Etapas: `visita`, `inicio` (abriu o form / focou campo), `etapa1` e `dados` (só `/`,
    form em 2 passos), `lead` (lead salvo: faturamento escolhido em `/`, envio em `/novo`),
    `qualif_dif`, `qualif_urg`, `qualif_fim` (só `/novo`). Lista fixa em `functions/api/etapa.js`.
  - Depois do cadastro (desde 2026-10-28, só `/`): ao salvar o lead a `/` grava `fx_pag` no
    sessionStorage; `/obrigado` e `/resultado` usam isso (`fxEtapa`) para contar no funil da `/`:
    `simulador` (form do topo abriu o simulador), `resultado`, `wa_resultado` (clique em qualquer
    `.js-wa`), `obrigado`, `wa_obrigado`. Sem `fx_pag` (ex.: veio da `/simulacao`) não conta.
    `bot` não vem do site: a `/api/funil-pagina` liga o lead (`leads.session_id` + e-mail) ao
    `webhook_log` do BotConversa (resultado 200, depois do lead).
  - Leitura: `GET /api/funil-pagina?since&until[&prevSince&prevUntil]` (JWT, datas de Brasília):
    totais, por dia, período anterior e origem (join com `sessions`: Meta = fbclid ou utm
    facebook/fb/ig/instagram/meta; Google = gclid ou utm google*; resto = Outros). Medição começou em 2026-10-27.
  - Visitas incluem tráfego fora dos anúncios: não batem com `landing_page_view` do Meta.
- **Aba Página** (`#pagina`): **uma página de captação por vez** — botões "Página: / · /analise" no topo
  (`.pg-sel`, `state.pg`; sem escolha, `paginaSel` pega a que mais teve visitas no período). Resumo, 4 KPIs,
  funil dos anúncios, funil contado pelo site, depois do cadastro, gráfico, mês a mês e origem.
  - **Por que (2026-11-27):** desde 10/11 o anúncio leva à `/analise`, e a aba só lia a `/`: dividia as
    visualizações do Meta (todas as páginas) pelos leads só da `/` e mostrava 3,8% de conversão em nov
    (o real era ~9%). O Meta **não separa `lpv` por página**: `diaPagina` decide para onde o anúncio levou
    em cada dia (antes de 27/10 = `/`; depois, a página com ≥ 90% das visitas do `funil_etapas` no dia;
    dia dividido = nenhuma) e o funil dos anúncios usa **só os dias da página escolhida** (avisa
    "só os N dias…"). Comparação com o período anterior só quando os dois períodos inteiros foram da
    página (`prevDaPagina`).
  - **Histórico (desde 17/06):** funil dos anúncios = visualizações da página (Meta, `lpv`) →
    rolaram 1/4 (`ScrollDepth25`, **só a `/` manda**) → WhatsApp e pet shop (`Lead`) → lead
    (`Lead<faixa>`), eventos da tabela `events` da `/` e da `/analise` (a `/analise` usa o formulário
    do topo da `/`, mesmos eventos), só sessões do Meta. A API devolve `p` (`atual`/`analise`) em
    `histDias`/`histPrev`/`histMes`. Mês a mês desde junho **soma as duas páginas**.
  - **Funil contado pelo site** (`PG_ST`): `/` = visita → começou → WhatsApp e pet shop → lead;
    `/analise` = visita → começou → nome e e-mail → WhatsApp e pet shop → lead. Na `/` a etapa
    `etapa1` (nome e e-mail) **só existe no formulário do topo** (o de baixo é de um passo só), por isso
    fica fora do funil dela (antes aparecia "600%"). Passagem acima de 100% vira "etapas não comparáveis".
  - **Depois do cadastro · caminho até o WhatsApp** (por página): `/` = topo → simulador e baixo →
    obrigado; `/analise` = simulador. "Chegaram ao bot (aproximado)" = % **dos leads** (o bot recebe o
    contato também por outros caminhos e passava de 100% de quem clicou). Usa só dias desde
    2026-10-28 (`WA_DESDE`).
- **Funil comercial** (`#comercial`): investimento → leads (Meta, campanhas de
  cadastro) → reuniões → fechamentos, com taxa de passagem e custo por etapa.
  - Reuniões: planilha publicada do Google (CSV, colunas Cliente/Data/Status; conta
    status "Concluída" ou "Fechou"). URL no código, trocável pela var
    `COMERCIAL_SHEET_CSV`. API `functions/api/comercial.js`.
  - Fechamentos: **coluna Fechamentos do resumo mensal da mesma planilha** (Mês,
    Reuniões, Fechamentos). São por mês, sem data: o período conta os meses que toca
    **inteiros** (avisado na tela), célula em branco = "não informado" (não é zero), e
    a variação de fechamentos só aparece se os dois períodos cobrem meses inteiros e
    informados (senão o mesmo mês entraria nos dois lados).
  - A tabela D1 `comercial_fechamentos` (migration 0011) ficou sem uso: o lançamento
    pelo painel foi trocado pela planilha em 2026-10-23 (estava vazia).
  - A planilha não tem WhatsApp/e-mail: reunião e lead do CRM não são ligados um a
    um (só por nome, para o selo "fechou").
- Seguidores = `follower_count` do Instagram (orgânico + pago; o Meta não atribui
  seguidor a anúncio). A API só dá 30 dias, então cada acesso grava os dias na
  tabela D1 `ig_followers_daily` (migration 0009) e o histórico vai crescendo.
- Design: fundo `#F5F6F8`, destaque `#FF5A1F`, texto `#0E0F11`, fonte Onest.
- Linguagem: cada aba abre com um **resumo em português simples** (gerado dos
  números) e os rótulos evitam jargão ("Investido no período", "R$ X por lead").
  Cores das variações: verde = melhorou, vermelho = piorou, **cinza = investimento**
  (gastar mais não é bom nem ruim). Em `tone()`: `lowerIsBetter` true = custo,
  false = volume, null = neutro.
- **Conta de anúncios em uso: `4038372153047790` ("Pacttus pet")** — trocada em
  2026-10-19. A antiga `1118060079685162` não tem mais acesso.
  `META_ADS_TOKEN` é de **usuário do sistema** ("Dashboardtoken", app "Analise de
  Dados Pactus Pet"), não expira. Ele também enxerga a página e o IG @fluxxopet
  (`17841468174480500`) — dá pra puxar seguidores.

## Aba Saúde (`#saude`) — saúde do negócio no mês
- Responde 4 perguntas para **um mês** (o atual ou o de "Escolher mês"; nos outros períodos mostra o
  mês atual): faturamento do mês, bate a meta?, problema de ticket?, problema de conteúdo?
- **Feita para o CEO bater o olho** (pedido de 2026-11-05). Ordem da tela: navegação de mês (‹ mês ›,
  "Ir para <mês atual>"; os filtros de período do topo ficam escondidos nesta aba, `.v-saude .filters`)
  → card do mês (selo de status, faturamento grande, barra com a marca de onde deveria estar, 3 fatos:
  falta, projeção, mesmo período do mês anterior) + card da meta anual (selo, barra, "precisa vender
  por mês" × "vem vendendo por mês") → "Onde está o problema?" (frase + 4 sinais OK/Problema: leads,
  criativos, conversão, ticket; faturamento = leads × conversão × ticket) → gráfico mensal → "Ver os
  números" e "Editar metas" recolhidos (`<details>`; a edição abre sozinha quando não há meta nenhuma,
  e os botões "Definir…" abrem e rolam até ela). Classes `sz-*`; textos curtos, sem parágrafo de resumo.
  - Conversão = clientes do mês ÷ leads do anúncio do mês; OK se ≥ a taxa dos 3 meses anteriores (a
    mesma usada para calcular os leads necessários).
- **Faturamento = vendas novas**: soma do `valor` dos fechamentos (negócio em Boas-vindas ou depois),
  pela data do fechamento. Não é a receita da carteira. Vêm do **`/api/ac-vendas`** (`state.vendas`,
  `loadVendas`), leitura leve só com etapas + negócios das etapas de fechamento (`filters[stage]` na
  API): a API do ActiveCampaign leva 1–3 s por chamada e o `/api/ac-funil` completo chegou a 2 min na
  primeira leitura (2026-11-05: "não está puxando os dados"). Se o ac-vendas responder erro (ex.: a API
  ignorar o filtro por etapa), a aba cai para o `/api/ac-funil` (`vendasSaude()`). A regra e o código dos
  fechamentos são um só (`datarFechamentos` em ac-vendas.js, importado pelo ac-funil).
- **Metas** (definição do dono, 2026-11-05): meta de faturamento em R$ e **ticket-alvo** por mês, editáveis
  na própria aba. Tabela D1 `metas_mes` (migration 0014; `functions/api/metas.js`, GET/PUT, JWT, cria a
  tabela se faltar). Mês sem linha usa a do último mês anterior que tiver.
- Bate a meta: mês fechado = faturamento ≥ meta; mês atual = faturamento ≥ meta × dias passados ÷ dias do
  mês ("no ritmo"); projeção linear mostrada como "no ritmo atual, fecha em".
- Problema de ticket = ticket médio do mês (faturamento ÷ clientes) **abaixo do ticket-alvo**.
- Problema de conteúdo = **pouca demanda OU criativos cansados**:
  - demanda: leads do anúncio (Meta, campanhas de cadastro) abaixo do ritmo que a meta pede;
    leads necessários = ⌈meta ÷ ticket-alvo⌉ ÷ taxa de fechamento (clientes ÷ leads do Meta nos 3 meses
    anteriores cobertos pelo ActiveCampaign — mesma comparação da aba Comercial);
  - criativos: CTR (cliques no link ÷ impressões) caiu 15%+ ou custo por lead subiu 20%+ contra os 3 meses
    anteriores (`CTR_QUEDA`, `CPL_ALTA`; abaixo de 3.000 impressões no mês não avalia).
- Se a meta não está no ritmo e ticket/demanda/criativos estão ok mas fecharam menos clientes que o
  necessário, o resumo aponta **conversão no comercial**.
- **Meta anual** (pedido do dono, 2026-11-05: nov/26 a dez/27): um período de meses na tabela D1
  `metas_periodo` (migration 0015; `inicio`/`fim` 'AAAA-MM', criada pela API se faltar). O total é a
  **soma das metas mensais** (`metas_mes`) dos meses do período — não há um total guardado à parte, então
  mudar a meta de um mês muda o total. `PUT /api/metas {periodo:{inicio,fim}, meses:[{ym,meta,ticket}]}`
  grava o período e todos os meses de uma vez (`DB.batch`; exige um item por mês, máx. 36 meses) e troca
  períodos que se sobrepõem.
  - Editor (`#anoForm`): o total digitado se divide pelos meses (`distribuir`: crescimento opcional de
    X% ao mês, arredonda a R$ 100 e acerta a sobra no último mês); editar um mês refaz o total; o
    ticket-alvo digitado vale para todos os meses. Sem período valendo, aparece aberto no topo; com
    ele, recolhido no fim da aba.
  - Card "Bato a meta anual?" (só quando o mês mostrado está dentro do período): vendido no período até
    o mês mostrado × total; "no ritmo" = vendido ≥ metas dos meses anteriores + meta do mês × dias
    passados ÷ dias do mês; "faltam R$ X: R$ Y por mês daqui em diante" = falta ÷ meses restantes.
    O gráfico de faturamento × meta se estende até o fim do período (meses futuros só com a meta).
- Dados: `state.vendas` (ActiveCampaign), `mh` (Meta desde 2026-06-01, o mesmo da aba Página) e `state.metas`
  (`metas` e `periodos`). O gráfico usa `drawChart` com `group: 'mes'` e `lineAxis: 'y'` (meta no mesmo
  eixo do faturamento).
- **Velocidade** (2026-11-05, "está muito demorado"): a aba não espera `state.data` (Meta do período,
  que ela não usa) — `render()` segue sem ele para `saude`, e as 3 leituras (`loadAc`, `loadMetas`,
  `loadMh`) saem juntas na abertura. Abre com vendas + metas; os anúncios (`mh`) entram depois
  ("Carregando anúncios…", `semAds`). As leituras usam cache stale-while-revalidate no servidor
  (ac-funil sempre; meta-trafego só com `&swr=1`) e a página, vendo `geradoEm` vencido (`velho()`),
  busca de novo em 5/10/15 s. Dado que chega em segundo plano usa `renderSeguro()`: não redesenha
  com campo em foco ou formulário já digitado (`formSujo`), para não apagar o que está sendo digitado.

## Aba Comercial ← ActiveCampaign (`functions/api/ac-funil.js`)
- `GET /api/ac-funil` (JWT): lê funis, etapas, negócios, contatos e tarefas do tipo "Reunião" desde
  2026-07-01 com `AC_API_URL`/`AC_API_TOKEN`; cruza o contato de cada negócio com `leads` por e-mail
  e, se não bater, WhatsApp (DDD + 8 dígitos). Cache na borda (`comCache`, em ac-vendas.js, usado pelos
  dois): até 10 min serve direto; de 10 min a 24 h serve na hora e atualiza em segundo plano
  (`waitUntil`, trava de 90 s para uma atualização por vez; `X-Gerado` no cache); sem cache, lê na hora e,
  se a página desistir de esperar, a leitura continua (`waitUntil`) e fica guardada. `?fresh=1` (⟳) lê na hora.
- A API leva 1–3 s por chamada: `clienteAC` (ac-vendas.js) dá ritmo de no máx. ~4 chamadas começando por
  segundo (limite do AC: 5/s) e o ac-funil lê negócios ‖ tarefas e contatos/históricos 3 por vez
  (`emParalelo`). Mesma resposta da versão sequencial, ~2× mais rápido (teste com AC falso de 1,5 s/chamada).
- A data de cada fechamento achada no histórico (`dealActivities`) fica no D1 `ac_fechamento_data`
  (migration 0016, criada pela função se faltar): só fechamentos novos gastam requisição de histórico.
  Negócio cujo histórico não tem a entrada na etapa fica com `data = ''` e só é conferido de novo após 7 dias.
- Regras: nota "lead não compareceu" na tarefa = no-show; sem a nota e data passada = realizada;
  data futura = agendada. Fechamento = negócio em "Boas-vindas" ou etapa posterior do mesmo funil,
  datado pela entrada na etapa (`dealActivities`); sem histórico → `mdate`, marcado como aproximado.
- Pages Functions limita subrequisições por chamada: tudo cabe em `ORCAMENTO` (45). Se a conta
  crescer, as leituras param e aparecem em `avisos` (exibidos na aba).
- Oportunidades (número do funil) = negócios criados no período (`cdate`) que andaram no funil;
  embaixo, o recorte com lead do site de faturamento ACIMA de
  R$ 50 mil E que andou no funil: "Pré-Qualificação" ou etapa posterior, ou tarefa de Reunião;
  fora "Desqualificado" ("Oportunidade" no AC é a etapa de entrada, todo negócio nasce nela)
  — coorte pela etapa atual. Taxa acima de 100% vira "—" (reuniões de coortes anteriores).
- Valor dos fechamentos = `value` do negócio (centavos ÷ 100). ROI = (valor fechado − investido em
  leads) ÷ investido em leads. Fechamento com o valor padrão do
  site (`AC_DEAL_VALUE`) gera aviso: o comercial precisa atualizar o valor no ActiveCampaign.
- Se a rota falhar, a aba volta a usar a planilha (`/api/comercial`) e mostra o motivo.

## Central e login (`/central` → `central.html`)

- Pedido do dono em 2026-12-01: o login não deve mais cair no /trafego. A **central** é a tela depois do login. Ela tem
  só botões no meio: Marketing, Tráfego e Comercial (para `/painel#marketing`, `#trafego` e `#comercial`), Conteúdo (`/gestao#conteudo`) e CRM
  (para `/admin#crm`, incluído em 01/12). O `/admin` também pede login com `?volta=`.
- O `login.html` manda para `?volta=` (só caminho interno, começando com `/` e uma letra) ou, sem ele, para `/central`.
  - O `/gestao` pede login com `/login?volta=<caminho + #aba>`. Assim, quem abre um link direto (ex.:
    `/gestao#gravacoes`) volta para ele depois da senha.
  - Token vencido é apagado no login. O `/gestao` apaga o token quando a API responde 401. Sem isso, o login e a
    página ficariam mandando um para o outro.
- Desde 2026-12-07 a central usa o visual do /painel e do /dossie (azul Fluxxo, Satoshi, Luna, ícones em SVG no próprio HTML).
- Desde 2026-12-07 o `login.html` usa o visual da central (azul Fluxxo, Satoshi, Luna) e tem o
  botão de mostrar a senha. O visual antigo, escuro com azul e fonte Anton, saiu em 01/12.
- No /gestao, o menu de baixo mostra só as abas da área da tela aberta (`AREAS` em `irPara`), mais o botão "Central":
  - Conteúdo: Conteúdo e Gravações.
  - Marketing: Resumo, Tráfego e Marketing.
  - Comercial: Comercial.
  - Um link interno (`data-ir`) para outra área troca o menu junto.
- O token continua em `sessionStorage`: cada aba nova pede a senha. A marca no topo do /gestao leva de volta à central.

## Painel de Gestão (`/gestao` → `gestao.html`)
- Pedido do dono (2026-11-06): a direção do protótipo `../dashboard-gestao` (5 telas, cada uma responde
  uma pergunta: Resumo, Tráfego, Conteúdo, Marketing, Comercial), com o **nosso visual** e **dados reais**.
  Mesmo login do /trafego (`vt_token`). **Painel à parte** (pedido de 2026-11-06: "separa a gestão… tirando
  desse dash"): sem link no /trafego nem no /admin, e sem a barra de ícones deles — só a marca e o ⟳ no topo.
  Acesso direto pelo endereço /gestao.
- O `<style>` do /trafego vai **copiado** no começo do `gestao.html` (mesma cara: cards, KPIs, `.summary`,
  menu flutuante `.views`); o que é só do /gestao usa classes `gx-*`. Mudou o visual do /trafego? copie de novo.
- Período: últimas 4, 8 ou 12 semanas (até hoje) contra o mesmo tanto antes; gráficos com semanas de 7 dias
  terminando hoje (período em laranja, comparação em cinza). Sem comparação quando a fonte não cobre o período
  anterior (Meta desde 01/06, leads desde 17/06, ActiveCampaign desde 01/07).
- **Filtro de mês** (`#mesSel`, pedido de 2026-11-06): mês fechado × mês anterior inteiro; mês atual × o mesmo
  trecho do mês anterior (`janelas()`); os textos vêm de `P()` (ex.: "em outubro", "o mesmo trecho de outubro")
  e os gráficos passam a ser por mês, os 6 meses até o escolhido (desde jun/26). Escolher semanas limpa o mês.
  A escolha fica em `localStorage` (`gestao_prefs`: `sem`, `mes`).
- Fontes: `/api/meta-trafego` (24 semanas, `swr=1`; e as campanhas do período), `/api/gestao-leads`
  (novo: leads do site agregados por dia × faixa × origem × UTM, **sem dados pessoais**), `/api/ac-funil`
  (reuniões, vendas, etapas), `/api/metas` (meta anual) e `/api/meta-anuncios` (novo, só na tela Conteúdo:
  insights por anúncio com vídeo de 3 s, ThruPlay, 25/50/75/100% e tempo médio — **hold rate = chegaram a 75% ÷ 3 s** (definição do dono, 2026-11-30; antes era ThruPlay), miniatura do criativo, e posts do Instagram com alcance,
  salvamentos e compartilhamentos — se o token não ler essas métricas, cai para curtidas e comentários).
- Definições: Leads = cadastros do site (todas as origens); **MQL = faturamento acima de R$ 50 mil** (regra do
  Comercial); CPL = investimento total ÷ leads; passagem = reuniões marcadas ÷ MQL; comparecimento = realizadas
  ÷ marcadas; conversão = vendas ÷ realizadas; CAC = investimento ÷ vendas; ciclo = mediana de dias do negócio
  criado (`criado`, vindo de `datarFechamentos`) à venda. MQL por anúncio: UTM `utm_content`/`utm_term` = id
  do anúncio. Origem: `anuncio_ig`/`anuncio_fb` (utm_medium pago), `organico`, `google`, `meta` (fbclid sem UTM).
- **Leitura de relance** (2026-11-06, "a experiência do usuário ainda está ruim"; o funil continua **por
  período**, escolha do dono): cada tela = título + pergunta, um card-resposta (`hero`: selo verde/vermelho,
  número grande, barra e 3 fatos — o padrão `sz-*` da aba Saúde) ao lado de um funil em barras (`funil()`:
  frase da taxa entre as etapas, "44% viraram MQL"; a que mais caiu > 5%, com ≥ 10 na base, em vermelho);
  depois gráficos semanais e listas (anúncios, campanhas, vendas) com miniatura e barra, posts em grade.
  Sem tabelas largas. Variação: contagem pequena (< 20) em número ("+1"), o resto em % arredondado, abaixo
  de 5% = "estável". Comercial: a meta do período soma só os dias que têm meta; se ela começa no meio do
  período, o card compara a receita desde esse dia ("Receita desde 01/11, quando a meta começa").
- Cuidado com nomes de classe: o visual copiado estiliza classes soltas do /trafego (ex.: `.top`, o
  cabeçalho, que no celular ganha margem negativa). Use classes `gx-*` ou aninhadas; `colisao.cjs` (rascunho)
  ajudou a conferir.
- **Tela Conteúdo** (enxugada a pedido do dono em 2026-11-30: "é muita informação, quem vê se perde"). A ordem é:
  1. **Repetir × Cortar ou refazer**: os cards de custo por lead.
  2. **Direcionamento** (`conteudoMetodoHtml`), com o botão de período "do filtro" × "Tudo desde jun/26" (`S.ret.tudo`, salvo
     em `localStorage.gestao_ret`):
     - **O que fazer agora**: até 3 recados.
       - seguidor: N de 2 posts validados + custo por seguidor da conta;
       - comentário: N de 1–2 posts validados;
       - o post Promissor mais barato para escalar ou, se não houver, o trecho do vídeo que mais perde gente.
     - **Até onde as pessoas assistem**: curva média com hook, hold, tempo médio e investido, na largura toda.
       - O card "Próximos posts" (modelos de `PAUTA`) saiu em 01/12 a pedido do dono. O que gravar fica na aba
         Gravações. `PAUTA` continua no código, sem uso na tela.
     - **Conteúdos**: uma lista só, do maior investimento ao menor. Mostra 8 e o resto fica em "Ver mais". Cada linha traz:
       - etiquetas (objetivo, zona e tipo; campanha para lead e venda);
       - investido e resultado;
       - próximo passo;
       - status e custo pelo método (ou custo por lead);
       - hook e hold.
  3. **Posts do Instagram**.
  - As explicações ficam no "i" dos títulos (`hint`), não em notas.
  - Saíram (repetiam informação): "O que os números dizem", "Por campanha", os filtros de campanha e de ordem, a lista
    "Todos os anúncios" e "Cada post pelo método".
  - **Hook** = visualizações de 3 s ÷ impressões; **hold** = 75% ÷ 3 s. Conteúdo = anúncios com o mesmo nome na mesma
    campanha somados (`agrupar`).
  - **Método** = skill `marketing-copy-instagram` (em `~/.claude/skills/`):
    - **Objetivo** (`classifica`): Comentário se o texto pede "comenta"; Seguidor se é da campanha de Seguidores ou pede "me
      segue"; lead e venda ficam fora.
    - **Metas** (`METODO`): R$ 1,50 por seguidor e R$ 3,50 por comentário, julgadas após investir 10× a meta. Status: Validou,
      Não validou, Promissor ou Pouco dado.
    - **Custo por seguidor do post é estimado**, porque o Meta não atribui seguidor a anúncio: visitas ao perfil do post ×
      (seguidores novos ÷ visitas da conta, nos dias com `followers` no meta-trafego). Como inclui orgânico, é otimista.
    - **Zona e tipo** saem só do gancho (nome + 280 primeiros caracteres da legenda, `texto` da API). O fim da legenda é
      chamada para ação e não indica a zona.
    - Etiquetas no nome do anúncio têm prioridade: `[Seguir]`/`[Comentar]`, `[Case]`/`[Passos]`/`[Verdade]` e `Z1`–`Z4`.
    - Se a skill mudar, atualize `METODO`, `RX`, `PAUTA` e este trecho.
- **Tela Gravações** (`#gravacoes`, criada em 2026-11-30 depois da reunião de conteúdo com o dono). É o sistema dos vídeos
  a gravar toda semana (meta de 3, `GV_META`). Os dados ficam no D1, em `ganchos` e `gravacoes`
  (`functions/api/gravacoes.js`, migration 0018; a API cria as tabelas se faltarem).
  - O dono pediu em 01/12 que fosse "fácil de ler e entender". Por isso a tela usa rótulos em português claro
    (`GV_ETAPA`: "Para quem está pronto para contratar"; `GV_LINHA`: o que cada tipo de vídeo faz). Todo cartão segue a
    mesma ordem, e o filtro de período fica escondido nesta tela. Ordem da tela:
  1. **Como usar + O que significa** (`gvGuia`): os 4 passos (inclui Stories todo dia) e a legenda de gancho, meio,
     fundo, hook e hold.
  2. **Vídeos para gravar**: semana navegável. Cada vídeo traz:
     - título e "para quem é";
     - o gancho por extenso, em destaque;
     - o que o vídeo faz, formato, onde publicar e como terminar;
     - roteiro recolhido e "Atenção";
     - andamento 1. Roteiro pronto → 2. Gravado → 3. Publicado.
  3. **Ganchos em teste**: lista com código `G1`…, onde está sendo usado e o resultado.
     - O resultado vem em frases: "15 de cada 100 pararam nos 3 primeiros segundos (pior que a média da conta)".
     - A decisão (A testar, Testando, Funcionou, Não funcionou) é do dono. "Testando" aparece sozinho quando já há
       anúncio com o código.
     - O código vai no nome do anúncio no Meta (`[G1] Alvará no lixo`). `gvMetricas` soma esses anúncios desde jun/26
       (`S.ads.tudo`).
  4. **Anúncios da página de cadastro** (`tipo = 'anuncio'`): vídeos de "sangramento" para a campanha de captura, uma
     página por dor. Os que faltam publicar vêm primeiro.
  - O formulário (novo/editar, vídeo ou gancho) guarda o rascunho em `S.gvForm`. `render()` não redesenha enquanto
    alguém digita nele (`gvEditando`).
  - Tese da reunião: quem fecha rápido é quem está "sangrando" (frustrado com o contador). Meio = Stories, vídeo
    explicativo ou live. Fundo = justificativa de fracasso + bastidor (prova, cases).
  - **Ciclo, fase 1** (pedido do dono em 2026-12-01: "o sistema precisa analisar se foi postado o que planejou e o
    resultado"):
    - **Planejado × feito**, logo abaixo da semana (`gvPlanoFeito`). Para cada vídeo e anúncio da semana mostra:
      - se foi postado no Instagram;
      - se virou anúncio;
      - o resultado;
      - os posts da semana fora do plano.
    - **Ligar o vídeo ao post** (`gravacoes.post_id`, migration 0019). O painel sugere o post cuja legenda tem
      ≥ 50% das palavras do gancho ou do título (`gvParecido`, de 3 dias antes a 20 dias depois da semana). O dono
      confirma ("É esse") ou escolhe outro. Ligado = Publicado.
    - **Anúncios do vídeo** (`gvAdsDo`): os que impulsionam o post (`ig` = `effective_instagram_media_id`, novo no
      meta-anuncios). Sem eles, os com `[G#]` no nome. No anúncio da página, os da campanha de captura.
    - **Veredito** (`gvVeredito`, mesmo vocabulário: Funcionou, Não funcionou, Promissor, Pouco dado, Na média):
      - anúncio com lead: custo por lead contra a média da conta na captura, julgado após 3× essa média;
      - post impulsionado: o método da skill (`avalia`);
      - só orgânico: salvamentos + compartilhamentos + comentários ÷ alcance contra a média dos posts.
      - Aparece no cartão do vídeo com o "Próximo passo" e, nos ganchos, como "O painel diz". A decisão final
        continua sendo do dono.
    - Fases seguintes, combinadas e não feitas:
      - 2: lead, reunião e venda por gancho (`utm_content`/`utm_term` dos leads trazem o id do anúncio) e Stories
        lidos todo dia;
      - 3: "Montar próxima semana".
    - Metas provisórias até o dono passar as dele: custo por lead do fundo (hoje, a média da conta) e o que conta
      como sucesso no meio do funil.
- Ainda não medido (aparece como "não medido"): vendedor, motivos de perda/desqualificação, tempo até o 1º
  contato, nutrição.

## CRM do admin (`/admin#crm`)
- Kanban com busca, filtros (faixa, tag, follow-up atrasado/hoje/sem próximo contato,
  salvos no `localStorage` como `crm_filters`), faixa do funil no topo, botão de
  WhatsApp e "Mover para…" em cada card (funciona no celular, onde arrastar não
  funciona), aviso com "Desfazer" ao mover e reversão se o PATCH falhar.
- Ordem dentro da coluna: follow-up atrasado → hoje → mais recentes. 40 cards por
  coluna + "mostrar mais".
- **Etapas e lista de tags ficam no banco** (tabela `crm_config`, migration 0010;
  API `functions/api/crm-config.js`, GET/PUT). Todos os aparelhos veem as mesmas.
  O `localStorage` (`vt_stages`, `vt_tags`) é só cópia de segurança se a API cair.
  Na 1ª abertura com o banco vazio, o painel sobe as etapas/tags daquele navegador
  **somadas às já usadas nos leads** (recupera etapas criadas em outros aparelhos).
  Leads com etapa que não está na lista ainda aparecem em "Outras etapas".
- **Renomear etapa** (lápis no topo da coluna ou duplo clique no nome): o PUT de
  `/api/crm-config` com `rename: {from, to}` troca o nome na lista **e** faz
  `UPDATE leads SET etapa` na mesma transação (D1 batch).
- Lead sem etapa (o site grava `'Sem contato'`, default da coluna) aparece sempre na
  **1ª etapa** da lista, qualquer que seja o nome dela. Não fixar "Contato inicial"
  no código: usar `firstStage()`.
- Ficam no navegador só preferências pessoais: tema (`vt_theme`) e filtros do CRM
  (`crm_filters`). Regra combinada: **dado compartilhado sempre no banco**.

### Página de origem do lead (identificador por página — 2026-11-09)
- Coluna `leads.pagina` (migration 0017; as funções criam a coluna se faltar). A `/api/submit` grava
  `body.pagina` ou, se o formulário não mandar, o caminho do **Referer** normalizado (`/`, `/novo`,
  `/analise`, `/lp` — sem `.html` e sem barra final; vazio se não der para saber). Cadastro/importação
  no admin (`/api/leads/import`) grava `'manual'`.
- `GET /api/leads` devolve `pagina_lead`: a coluna; se vazia (leads antigos), deduz pela etapa `lead` em
  `funil_etapas` (`atual`→`/`, `novo`→`/novo`, `analise`→`/analise`, só existe desde 27/10) ou pelo clique
  do Google na sessão (`gclid`/`utm_source=google*` → `/lp`). Sem nada disso = "Antes do registro"
  (na base em 09/11: ~40 leads deduzidos como `/`, ~277 de antes de 27/10 sem página).
- Admin: a coluna "Origem" da lista (sempre vazia) virou **"Página"**, com filtro só das páginas que têm
  lead e a contagem; no CRM, filtro **"Todas as páginas"** (`#crmPag`, salvo em `crm_filters.pag`) — com
  ele as colunas mostram o funil de cada página (conversão por página); etiqueta curta no card (verde =
  página nova `/analise`) e campo "Página" na gaveta. Nomes em `PAGINAS_LEAD`/`PAGINAS_CURTO` no
  admin.html — **página nova de captação: incluir lá e mandar `pagina` no payload da `/api/submit`**.

## Integração BotConversa → ActiveCampaign
- Endpoint: `functions/api/botconversa.js` → rota `POST /api/botconversa?token=<BC_WEBHOOK_SECRET>`
- Quando o lead deixa o e-mail no bot, cria/atualiza o contato no ActiveCampaign e abre um
  negócio na etapa **"Lead"** (funil "Fluxxo de relacionamento").
- Dedupe: por e-mail (contato) e por funil (não cria 2º negócio no mesmo funil).
- Secrets configurados no Pages: `AC_API_URL`, `AC_API_TOKEN`, `AC_PIPELINE_ID`,
  `AC_STAGE_ID`, `AC_DEAL_OWNER_ID`, `BC_WEBHOOK_SECRET`.
- Body esperado (JSON): `{ "nome": "...", "email": "...", "telefone": "..." }`.

## Secrets do Pages (não estão no repo)
Inventário conferido em 2026-08-06 via `wrangler pages secret list --project-name fluxxopet`:

| Secret | Status |
|---|---|
| `AC_API_TOKEN`, `AC_API_URL`, `AC_DEAL_OWNER_ID`, `AC_PIPELINE_ID`, `AC_STAGE_ID` | ✅ |
| `ADMIN_PASSWORD`, `JWT_SECRET`, `BC_WEBHOOK_SECRET` | ✅ |
| `META_ADS_TOKEN`, `META_ADS_ACCOUNT_ID` | ✅ |
| **`META_CAPI_TOKEN`** | ❌ **AUSENTE — o CAPI do Meta não envia nada desde a migração de junho** |
| `GA4_API_SECRET` | ❌ ausente (bloco GA4 do `tracker.js` fica inativo; ok se não usar) |

> O `META_PIXEL_ID` é `[vars]` no `wrangler.toml`, então viaja no git e sobreviveu à
> migração. O `META_CAPI_TOKEN` é secret e mora só no painel — ficou na conta antiga.
> Resultado: URL do CAPI saía com `access_token=undefined`, o Facebook rejeitava e o
> `catch` engolia. Hoje o `tracker.js` grava `CONFIG AUSENTE: …` em `events.meta_response`
> em vez de falhar calado.

### Perfis cf nesta máquina
`fluxxo-pet-novo` → conta atual `f16ea8ca…` (**usar este**).
`fluxxo-pet` → conta **antiga** `e4a039cf…` — não usar.
⚠️ Em shell não-interativo o `cf-on` falha com "Profile not found" porque `$CF_TOKENS`
não vem definido. Contornar com:
`export CF_CONFIG="$HOME/.config/cloudflare"; export CF_TOKENS="$CF_CONFIG/tokens"`

## Dossiê de conteúdo (`/dossie` → `dossie.html`)
- Pedido do dono em 2026-12-07. Porta "Dossiê" na central; abre com o login do painel.
- `dossie.html` é só a casca. O HTML fica no D1 (tabela `paginas`, slug `dossie`, migration 0020) e sai em `GET /api/dossie` (JWT).
- **Este repositório é público: não commitar o conteúdo do dossiê.** Para atualizar, gravar o HTML novo na tabela `paginas`; não precisa de deploy.

## Painel de marketing e comercial (`/painel` → `painel.html`)
- Pedido do dono em 2026-12-07: marketing e comercial com o visual do dossiê, fácil de ler, com números que se atualizam sozinhos.
- Só leitura, com o login do painel. Nenhum dado no HTML (repositório público): tudo vem de `/api/ac-funil` (campo `negocios`),
  `/api/meta-trafego`, `/api/gestao-leads`, `/api/funil-pagina`, `/api/meta-anuncios` e `/api/metas`.
- Nome e telefone vêm de formulário aberto: passar sempre por `esc()` e `zap()`.
- Texto: frases curtas, segunda pessoa, sem travessão, sem emoji, sem jargão. Fonte Satoshi e cores do dossiê.
- O `/gestao` continua igual e tem o detalhe; o link fica no fim da aba "O que fazer".
- Aba Geral (`#geral`, 2026-12-07): a primeira. Responde onde está o problema, qual mudança tem mais impacto e o que fazer primeiro.
  - `motor()` compara cinco partes (leads, marcar, aparecer, fechar, valor) com o que elas já foram; o valor, com o ticket da meta. O problema é a de maior ganho (`g`), a partir de 1,25.
  - Queda que pode ser acaso não conta (`caiu`). O texto do Comercial e a ordem de "O que fazer" seguem o mesmo `motor()`.
- Aba Funil (`#funil`, 2026-12-14): só tabelas, do clique no anúncio ao fechamento (pedido do dono: página bem simples).
  - Fontes: `/api/meta-trafego` (cliques e página carregada), `/api/funil-visitas` (etapas por visitante; a `/` só até 09/11) e `/api/ac-funil`.
  - Só campanhas de leads do Meta. Cada pessoa conta no dia em que chegou à página. Período: 7, 14 (padrão) ou 30 dias, ou datas livres (de 28/10/2026, quando o site começou a contar etapas, até ontem).
  - As últimas etapas se chamam sempre "Reunião marcada", "Reunião comparecida" e "Fechamento" (nomes do dono), nas quatro tabelas.
  - **Agora x média** (`contaM`, `sitF`, `ETM`): agora = período escolhido; média = tudo o que veio antes dele desde 06/07/2026 (`FU.hist`), nunca com o próprio período dentro. Pedido do dono: a coluna "Agora" vem antes da média. Substituiu a "métrica base" (recorde) em 14/12.
  - "Deixou nome, e-mail e WhatsApp" = evento `Lead` da tabela `events`, 1 por visitante. Não usar a tabela `leads` para taxa antiga: mais da metade dos cadastros de julho a outubro foi apagada no `/admin`.
  - Situação: "abaixo" ou "acima" só com diferença maior que o acaso (duas proporções, 95%). Diferença grande com menos de 100 casos sai com "poucos casos". Custo: normal até 10% de diferença.
  - "Antes e depois das mudanças" tem datas fixas.
  - **Mês a mês** (`mesesF`, `MESF`, `melhorF`): tela própria no menu à esquerda da aba (`#mes-a-mes`; no celular o menu fica em cima), pedido do dono. as mesmas métricas por mês (até 12), com a pessoa no mês em que deixou o contato. O melhor de cada linha (verde) só sai entre meses fechados com 20 dias ou mais de anúncio. "Melhor mês em reuniões" = menor custo por reunião marcada, com 5 ou mais.
  - Visual próprio, pedido do dono: fundo branco, sem caixas, linhas finas (`body.limpa`, só nesta aba).
  - As datas das mudanças comparadas ficam em `FU`, no `painel.html`: 30/11 (IA no atendimento) e 08/12 (botão do WhatsApp logo após o cadastro).
  - "Começou o formulário" é sobre as visitas do site, que passam um pouco dos cliques do Meta. Até 27/11 também contava o toque no botão que saiu.
- Aba Tráfego (`#trafego`, 2026-12-07): usa a largura toda da tela (`body.cheia`) e tem período de 7, 30 ou 90 dias. Só lê os dados quando abre.
  - Fontes: `/api/meta-trafego`, `/api/gestao-leads` e `/api/meta-detalhe` (públicos, anúncios, idade, gênero e lugar; só GET no Meta).
  - Leads são os do site (`utm_content` = anúncio, `utm_term` = público). Só idade, gênero e lugar usam a contagem do Meta.
  - Com menos de 20 leads no período, a aba não aponta culpado: diz que pode ser acaso.
