# YokoMonitor — Sistema de Monitoramento de Uptime

## Objetivo

Sistema que verifica a cada 5 minutos se os sites cadastrados estão no ar e envia email quando um site cai ou volta. Dashboard web para adicionar/remover sites e visualizar status e histórico. Custo zero (free tiers).

## Stack

- **Next.js 14 (App Router) + TypeScript + Tailwind** — deploy no Vercel (Hobby)
- **Supabase** (free) — Postgres para sites e histórico de checks
- **Resend** (free) — envio de emails de alerta (domínio yokotech.com.br verificado)
- **cron-job.org** (externo, configuração manual) — chama a rota de verificação a cada 5 min

> Importante: NÃO usar Vercel Cron — no plano Hobby ele roda no máximo 1x/dia. O gatilho é externo (cron-job.org).

## Variáveis de ambiente (.env.local)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
CRON_SECRET=          # string aleatória longa; protege a rota de check
ALERT_EMAIL_TO=       # email do Lucas que recebe os alertas
ALERT_EMAIL_FROM=monitor@yokotech.com.br
NEXT_PUBLIC_APP_URL=  # url do app no Vercel
```

## Schema (Supabase)

```sql
create table sites (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null unique,
  active boolean not null default true,
  status text not null default 'unknown',        -- 'up' | 'down' | 'unknown'
  consecutive_fails int not null default 0,
  last_checked_at timestamptz,
  last_status_change_at timestamptz,
  created_at timestamptz not null default now()
);

create table checks (
  id bigint generated always as identity primary key,
  site_id uuid not null references sites(id) on delete cascade,
  ok boolean not null,
  status_code int,
  response_time_ms int,
  error text,
  checked_at timestamptz not null default now()
);

create index idx_checks_site_time on checks(site_id, checked_at desc);
```

- Acesso ao banco apenas via server (service role key em route handlers / server actions). Não expor escrita pelo client.
- Opcional: job de limpeza mantendo só 30 dias de `checks` (pode ser um delete dentro da própria rota de check, 1x ao dia).

## Seed inicial

| name        | url                              |
|-------------|----------------------------------|
| YokoTech    | https://yokotech.com.br          |
| Isa Madeu   | https://isamadeu.pages.dev       |
| Celie Doces | https://celiedoces.pages.dev     |

## Rota de verificação — `GET /api/cron/check`

1. Autenticação: exigir header `Authorization: Bearer ${CRON_SECRET}`. Sem ele → 401.
2. Buscar todos os sites com `active = true`.
3. Para cada site (em paralelo, `Promise.allSettled`):
   - `fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(10_000), headers: { 'User-Agent': 'YokoMonitor/1.0' } })`
   - `ok = response.status >= 200 && response.status < 400`
   - Medir `response_time_ms` com `performance.now()`
   - Timeout ou erro de rede → `ok = false`, salvar mensagem em `error`
4. Inserir registro em `checks` para cada site.
5. **Máquina de estados (anti-spam e anti-falso-positivo):**
   - Check OK:
     - `consecutive_fails = 0`
     - Se status era `'down'` → status = `'up'`, atualizar `last_status_change_at`, **enviar email de recuperação**
     - Se era `'unknown'` → status = `'up'` (sem email)
   - Check falhou:
     - `consecutive_fails += 1`
     - Se status era `'up'` ou `'unknown'` E `consecutive_fails >= 2` → status = `'down'`, atualizar `last_status_change_at`, **enviar email de queda**
     - Se já era `'down'` → não enviar nada
6. Sempre atualizar `last_checked_at`.
7. Retornar JSON resumido: `{ checked: n, down: [...], duration_ms }`.

### Emails (Resend)

- **Queda:** assunto `🔴 [SITE CAIU] {name}` — corpo com url, status code/erro, horário (America/Sao_Paulo) e link para o dashboard.
- **Recuperação:** assunto `🟢 [SITE VOLTOU] {name}` — corpo com url, tempo total fora do ar (now - last_status_change_at) e horário.
- HTML simples inline, sem dependência de template engine.

## Dashboard — `/`

Página única, server component com revalidação curta (ou refetch client a cada 60s):

- **Lista de sites** em cards/linhas: indicador de status (verde/vermelho/cinza), nome, url, último check (tempo relativo "há 3 min"), tempo de resposta do último check, uptime % das últimas 24h (calculado de `checks`).
- **Adicionar site:** form com name + url (validar url com `new URL()`, normalizar para incluir https://). Server action.
- **Remover site:** botão com confirmação. Server action (delete em cascata remove o histórico).
- **Pausar/retomar:** toggle de `active`.
- **Detalhe (opcional, fase 2):** ao clicar no site, mostrar histórico das últimas 24h (lista ou mini gráfico de barras com response time).

### Proteção do dashboard

Fase 1: middleware com Basic Auth simples (user/senha em env vars) — suficiente para uso pessoal, evita o overhead do Supabase Auth.

## Design

Seguir a taste-skill do projeto (sem Inter, sem gradientes roxos, sem três cards iguais). Paleta YokoTech: navy `#16164a` / azul `#2140bc`. Visual de painel de status limpo, dark-friendly. Microinterações discretas (pulse no indicador verde, transição no toggle).

## Ordem de implementação

1. Setup Next.js + Supabase client + schema SQL + seed
2. Rota `/api/cron/check` com máquina de estados (testar manualmente via curl com o Bearer)
3. Integração Resend + templates de email (testar forçando uma url inválida no seed)
4. Dashboard com CRUD de sites
5. Basic Auth no middleware
6. Deploy Vercel + env vars

## Configuração manual pós-deploy (fazer à mão, fora do código)

1. **Resend:** verificar domínio yokotech.com.br (registros DNS) e criar API key.
2. **cron-job.org:** criar conta gratuita → novo cron job:
   - URL: `https://{app}.vercel.app/api/cron/check`
   - Intervalo: a cada 5 minutos
   - Header: `Authorization: Bearer {CRON_SECRET}`
   - Timeout: 30s
3. Testar o ciclo completo: pausar um site fake com url inexistente e confirmar que o email chega após 2 falhas (~10 min).

## Critérios de aceite

- [ ] Site fora do ar gera exatamente 1 email após 2 falhas consecutivas
- [ ] Site recuperado gera exatamente 1 email de retorno com o tempo de downtime
- [ ] Oscilação de 1 falha isolada NÃO gera email
- [ ] Adicionar/remover/pausar sites pelo dashboard funciona sem deploy
- [ ] Rota de check sem o Bearer correto retorna 401
- [ ] Os 3 sites do seed aparecem como "up" no dashboard
