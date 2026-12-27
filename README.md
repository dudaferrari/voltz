<p align="center">
  <img src="public/icon-192.png" width="96" height="96" alt="Ícone do Voltz" />
</p>

<h1 align="center">Voltz · Organizador Pessoal</h1>

<p align="center">
  Aplicativo web de organização pessoal em que tudo acontece dentro de pastas.<br />
  React, TypeScript, Supabase e Vercel.
</p>

---

## O que é

O Voltz é um organizador de tarefas pensado para uso pessoal. Em vez de uma lista geral, as tarefas ficam
separadas em pastas que você cria e personaliza, como Casa, Faculdade, Estudos, Projetos ou Pessoal. A tela
inicial mostra só as pastas. Ao abrir uma delas, você vê as tarefas daquela pasta e o progresso.

Funciona no computador e no celular. Pode ser adicionado à tela inicial do celular e abre em tela cheia, como um
aplicativo.

## Funcionalidades

**Pastas**
- Criar, editar e excluir pastas.
- Nome, cor (10 opções) e ícone (26 opções) personalizados, com prévia ao editar.
- Contador de tarefas pendentes e barra de progresso em cada pasta.
- Busca de pastas e sugestões prontas no primeiro uso.

**Tarefas**
- Criar, editar e excluir tarefas, cada uma dentro da sua pasta.
- Marcar como concluída ou pendente, com atualização imediata na tela.
- Descrição, prioridade (baixa, média ou alta), prazo e horário, todos opcionais.
- Aviso de tarefa atrasada.
- Tarefas "todo dia": depois de marcada, a tarefa volta a ficar pendente após 12 horas.
- Checklist dentro de cada tarefa: adicionar, marcar, renomear e remover itens.
- Filtros (pendentes, concluídas, todas), ordenação (prazo, prioridade, mais recentes) e opção de limpar as concluídas.

**Conta e dados**
- Entrada por link mágico enviado por e-mail, sem senha. A sessão fica salva em cada aparelho.
- Exportação de todos os dados em um arquivo JSON, para backup.

## Tecnologias

| Camada | Ferramenta | Função |
|---|---|---|
| Interface | React 19 + TypeScript | Componentes e tipagem |
| Build | Vite | Servidor de desenvolvimento e build de produção |
| Navegação | React Router | Rotas entre telas |
| Dados no front | TanStack Query | Cache, estados de carregamento e erro, atualização otimista |
| Ícones | Lucide | Ícones da interface e das pastas |
| Estilo | CSS puro com variáveis | Tema roxo e lilás, sem framework de CSS |
| Banco e login | Supabase (PostgreSQL + Auth) | Persistência, autenticação e segurança por linha (RLS) |
| Hospedagem | Vercel | Publicação do site |

Todas as ferramentas usadas têm plano gratuito suficiente para uso pessoal.

## Arquitetura

O app é uma SPA (página única) que fala direto com o Supabase. Não há servidor próprio: a segurança fica no
banco, com políticas de RLS que só deixam cada usuário ler e alterar os próprios registros.

O código de cada funcionalidade é dividido em três camadas:

```
Componentes (telas)  ->  hooks.ts (TanStack Query)  ->  api.ts (chamadas ao Supabase)
```

- **api.ts** contém só as consultas ao banco. Trocar de banco afetaria apenas esses arquivos.
- **hooks.ts** cuida de cache, recarregamento e atualizações otimistas (a tela muda antes da resposta do
  servidor e volta atrás se der erro).
- **Componentes** cuidam só da interface e da validação dos formulários.

Erros ao salvar aparecem como avisos na tela. Erros ao carregar mostram uma mensagem com opção de tentar de novo.

## Estrutura de pastas

```
src/
  app/                  Rotas, providers, proteção de login e tela de configuração
  components/ui/        Componentes reutilizáveis: Button, Modal, Field, Dropdown, Toaster, estados vazios
  features/
    auth/               Link mágico, sessão e perfil do usuário
    folders/            Tela inicial, cartões, formulário de pasta, cores e ícones
    tasks/              Página da pasta, tarefas, checklist, regras de tarefas diárias
    settings/           Nome, backup e sair da conta
    backup/             Exportação dos dados em JSON
  demo/                 Modo demonstração com dados de exemplo (fora do build de produção)
  lib/                  Cliente Supabase, datas, mensagens de erro, avisos
  types/                Tipos do domínio (Folder, Task, Subtask, Profile)
  styles/               Tokens de design (cores, raios, sombras) e estilos globais
public/                 Ícones do app e manifesto para instalação no celular
supabase/
  migrations/           SQL do banco: tabelas, triggers, view e políticas de RLS
  config.jsonc          Configuração do projeto Supabase (URLs de login)
```

Funcionalidades novas entram como novas pastas em `src/features/`, com uma migration nova em
`supabase/migrations/` e uma rota nova em `src/app/App.tsx`.

## Modelo de dados

```
auth.users (Supabase)
  |
  +-- profiles      1:1   nome de exibição
  |
  +-- folders       1:N   nome, cor, ícone, posição
        |
        +-- tasks   1:N   título, descrição, prioridade, prazo, horário, diária, concluída
              |
              +-- subtasks  1:N   título, concluída, posição (itens do checklist)
```

- Excluir uma pasta apaga as tarefas e os itens dela (`on delete cascade`).
- `completed_at` e `updated_at` são preenchidos por triggers no banco.
- A view `folder_summaries` calcula o total de tarefas e as pendentes de cada pasta.
- Todas as tabelas têm `user_id` e RLS ativado. As políticas também conferem que a tarefa pertence a uma pasta
  do mesmo usuário.

## Como rodar

Requisitos: Node.js 20 ou superior.

```bash
npm install
npm run dev        # http://localhost:5173
```

Sem as variáveis de ambiente, o app abre uma tela explicando o que falta configurar.

### Modo demonstração

```bash
npm run demo       # http://localhost:5180
```

Abre o app com dados de exemplo salvos só no navegador, sem precisar de banco. Serve para ver e testar a
interface.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run demo` | App com dados de exemplo, sem banco |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |
| `npm run preview` | Serve o build de produção localmente |
| `npm run typecheck` | Só a checagem de tipos |

## Configurar o próprio Supabase

1. Crie um projeto em [supabase.com](https://supabase.com/dashboard).
2. Aplique as migrations: pelo **SQL Editor**, rodando os arquivos de `supabase/migrations/` em ordem, ou pela CLI:
   ```bash
   npx supabase link --project-ref SEU_PROJECT_REF
   npx supabase db push
   ```
3. Copie `.env.example` para `.env.local` e preencha com a URL do projeto e a chave pública
   (*anon* ou *publishable*), em **Project Settings > API**. Nunca use a chave `service_role` ou `secret` no front.
4. Em **Authentication > URL Configuration**, coloque o endereço do app em *Site URL* e em *Redirect URLs*.
5. Entre pela primeira vez e depois desative **Allow new users to sign up**, para que só a sua conta tenha acesso.

## Publicar na Vercel

1. Importe o repositório na Vercel (o preset Vite é detectado automaticamente).
2. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Depois do primeiro deploy, adicione o endereço da Vercel nas URLs de login do Supabase.

O `vercel.json` redireciona as rotas internas (como `/pastas/...`) para o app.

## Próximos passos

A estrutura já prevê espaço para:

- Metas de longo prazo
- Tarefas recorrentes com outras frequências
- Relatórios semanais
- Planejamento diário
