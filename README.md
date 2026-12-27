# Organizador Pessoal

Organizador de tarefas por pastas. React + TypeScript + Vite, Supabase (Postgres + Auth) e Vercel.

## Rodar localmente

```bash
npm install
npm run dev        # http://localhost:5173
```

Sem o `.env.local`, o app mostra uma tela pedindo a configuração do banco.

## Ver o visual sem banco (demonstração)

```bash
npm run demo       # http://localhost:5180
```

Abre o app real com dados de exemplo salvos só no navegador. O botão **Demo**, no canto da tela, troca entre
dados de exemplo, primeiro uso e login. O código fica em `src/demo/` e não entra no build de produção.

## Configurar o Supabase (uma vez)

1. **Criar o projeto:** em [supabase.com/dashboard](https://supabase.com/dashboard), clique em **New project**. Escolha a região *South America (São Paulo)* e guarde a senha do banco.
2. **Criar as tabelas:** abra **SQL Editor → New query**, cole todo o conteúdo de `supabase/migrations/0001_init.sql` e clique em **Run**.
3. **Copiar as chaves:** em **Project Settings → API** (ou **Connect**), copie a *Project URL* e a *anon / publishable key*.
   Copie `.env.example` para `.env.local` e preencha os valores. Nunca use a chave `service_role` no app.
4. **URLs do link mágico:** em **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:5173` (depois troque pelo endereço da Vercel)
   - *Redirect URLs*: adicione `http://localhost:5173` e, depois do deploy, `https://SEU-APP.vercel.app`
5. **Entrar pela primeira vez:** rode `npm run dev`, digite seu e-mail e clique no link que chegar.
6. **Bloquear outras pessoas:** depois de entrar uma vez, vá em **Authentication → Sign In / Providers** e desative **Allow new users to sign up**.
   Assim só o seu e-mail consegue receber links de acesso.

> O plano gratuito do Supabase envia poucos e-mails por hora. Como a sessão fica salva em cada aparelho, isso só importa no primeiro acesso de cada um.
> Projetos gratuitos são pausados depois de ~7 dias sem nenhum acesso. É só reativar pelo dashboard.

## Publicar na Vercel

1. Suba o projeto para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório (o preset *Vite* é detectado sozinho).
3. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Depois do deploy, adicione a URL da Vercel no passo 4 do Supabase.

O `vercel.json` já redireciona as rotas internas (`/pastas/...`) para o app.

## Estrutura

```
src/
  app/              rotas, providers, proteção de login
  components/ui/    componentes reutilizáveis (Button, Modal, Field, Dropdown…)
  features/
    auth/           link mágico, sessão e perfil
    folders/        tela inicial, cartões e formulário de pastas
    tasks/          página da pasta, tarefas e checklist
    settings/       nome, backup e sair
    backup/         exportação em JSON
  lib/              cliente Supabase, datas, erros, toasts
  types/            tipos do domínio
  styles/           tokens de design e estilos globais
supabase/migrations SQL do banco (tabelas, RLS, triggers)
```

Cada feature tem `api.ts` (chamadas ao Supabase), `hooks.ts` (React Query) e os componentes dela.
Funcionalidades futuras (metas, recorrência, relatórios, planejamento diário) entram como novas pastas em
`features/`, com novas migrations e novas rotas em `src/app/App.tsx`.
