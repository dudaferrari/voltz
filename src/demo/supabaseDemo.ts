/**
 * Substitui `src/lib/supabase.ts` quando o app roda com `npm run demo` (ver vite.config.ts).
 * Imita só a parte do cliente Supabase que o app usa, guardando tudo no localStorage.
 * Nunca entra no build de produção.
 */
import { isMarked } from '../features/tasks/daily';
import { DEMO_USER, emptyDb, sampleDb, uuid, type DemoDb } from './demoData';
import { mountDemoPanel } from './demoPanel';

const DB_KEY = 'voltz-demo-db';
const SESSION_KEY = 'voltz-demo-logado';
const LATENCY_MS = 250;

type Row = Record<string, unknown>;
type Table = keyof DemoDb;

function load(): DemoDb {
  const saved = localStorage.getItem(DB_KEY);
  if (saved) return JSON.parse(saved) as DemoDb;
  const db = sampleDb();
  save(db);
  return db;
}

function save(db: DemoDb) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

const rowsOf = (db: DemoDb, table: Table) => db[table] as unknown as Row[];

/** Valores padrão que, no banco de verdade, vêm das colunas */
const DEFAULTS: Partial<Record<Table, Row>> = {
  folders: { position: 0 },
  tasks: { description: null, due_date: null, due_time: null, daily: false, completed: false, completed_at: null, position: 0 },
  subtasks: { completed: false, completed_at: null, position: 0 },
};

class Query {
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: Row = {};
  private filters: [string, unknown][] = [];
  private orders: string[] = [];
  private one = false;

  constructor(private source: string) {}

  select(_columns?: string) { return this; }
  insert(row: object) { this.action = 'insert'; this.payload = row as Row; return this; }
  update(row: object) { this.action = 'update'; this.payload = row as Row; return this; }
  delete() { this.action = 'delete'; return this; }
  eq(column: string, value: unknown) { this.filters.push([column, value]); return this; }
  order(column: string) { this.orders.push(column); return this; }
  single() { this.one = true; return this; }
  maybeSingle() { this.one = true; return this; }

  then<A, B = never>(
    onOk?: ((result: { data: any; error: unknown }) => A | PromiseLike<A>) | null,
    onFail?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): Promise<A | B> {
    return new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS))
      .then(() => {
        const rows = this.run();
        return { data: this.one ? (rows[0] ?? null) : rows, error: null as unknown };
      })
      .then(onOk, onFail);
  }

  private run(): Row[] {
    const db = load();
    const table = (this.source === 'folder_summaries' ? 'folders' : this.source) as Table;
    const matches = (row: Row) => this.filters.every(([column, value]) => row[column] === value);
    const now = new Date().toISOString();
    let result: Row[];

    if (this.action === 'insert') {
      const row = { ...DEFAULTS[table], id: uuid(), user_id: DEMO_USER.id, created_at: now, updated_at: now, ...this.payload };
      rowsOf(db, table).push(row);
      result = [row];
    } else {
      result = rowsOf(db, table).filter(matches);
    }

    if (this.action === 'update') {
      for (const row of result) {
        Object.assign(row, this.payload, { updated_at: now });
        if ('completed' in this.payload) row.completed_at = row.completed ? now : null;
      }
    }

    if (this.action === 'delete') {
      const removed = new Set(result.map((r) => r.id as string));
      if (table === 'folders') db.folders = db.folders.filter((f) => !removed.has(f.id));
      if (table === 'tasks' || table === 'folders') {
        db.tasks = db.tasks.filter((t) => !removed.has(t.id) && !removed.has(t.folder_id));
      }
      // Apagar em cascata, como no banco
      const taskIds = new Set(db.tasks.map((t) => t.id));
      db.subtasks = db.subtasks.filter((s) => !removed.has(s.id) && taskIds.has(s.task_id));
    }

    if (this.action !== 'select') save(db);

    if (this.source === 'folder_summaries') {
      result = result.map((folder) => {
        const tasks = db.tasks.filter((t) => t.folder_id === folder.id);
        return { ...folder, total_tasks: tasks.length, pending_tasks: tasks.filter((t) => !isMarked(t, t.daily)).length };
      });
    }
    if (table === 'tasks') result = result.map((t) => ({ ...t, subtasks: db.subtasks.filter((s) => s.task_id === t.id) }));

    return [...result].sort((a, b) => {
      for (const column of this.orders) {
        const [x, y] = [a[column] as string | number, b[column] as string | number];
        if (x !== y) return x < y ? -1 : 1;
      }
      return 0;
    });
  }
}

type AuthListener = (event: string, session: unknown) => void;
const listeners = new Set<AuthListener>();
const currentSession = () => (localStorage.getItem(SESSION_KEY) === 'nao' ? null : { user: DEMO_USER });

function setLoggedIn(value: boolean) {
  localStorage.setItem(SESSION_KEY, value ? 'sim' : 'nao');
  listeners.forEach((listener) => listener(value ? 'SIGNED_IN' : 'SIGNED_OUT', currentSession()));
}

const wait = () => new Promise((resolve) => setTimeout(resolve, LATENCY_MS));

const demoClient = {
  from: (source: string) => new Query(source),
  auth: {
    getSession: async () => ({ data: { session: currentSession() } }),
    onAuthStateChange: (listener: AuthListener) => {
      listeners.add(listener);
      return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
    },
    // Nenhum e-mail é enviado; para entrar, use o painel da demonstração
    signInWithOtp: async () => {
      await wait();
      return { error: null };
    },
    // Na demonstração, qualquer código de 6 números entra
    verifyOtp: async ({ token }: { token: string }) => {
      await wait();
      if (!/^\d{6}$/.test(token)) return { error: { message: 'Token has expired or is invalid' } };
      setLoggedIn(true);
      return { error: null };
    },
    signOut: async () => {
      await wait();
      setLoggedIn(false);
      return { error: null };
    },
  },
};

export const isSupabaseConfigured = true;
export const supabase = demoClient;

function openWith(db: DemoDb) {
  save(db);
  localStorage.setItem(SESSION_KEY, 'sim');
  window.location.assign('/');
}

mountDemoPanel([
  { label: 'Com exemplos', run: () => openWith(sampleDb()) },
  { label: 'Primeiro uso (vazio)', run: () => openWith(emptyDb()) },
  { label: 'Tela de login', run: () => setLoggedIn(false) },
  { label: 'Entrar no app', run: () => setLoggedIn(true) },
]);
