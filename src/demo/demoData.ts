import type { Folder, Priority, Profile, Subtask, Task } from '../types';

export interface DemoDb {
  profiles: Profile[];
  folders: Folder[];
  tasks: Task[];
  subtasks: Subtask[];
}

export const DEMO_USER = { id: '00000000-0000-4000-8000-000000000001', email: 'demo@exemplo.com' };

/** crypto.randomUUID não existe em http fora do localhost (ex.: abrindo pelo celular) */
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}

/** Data local (YYYY-MM-DD) a N dias de hoje */
function day(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface TaskSeed {
  title: string;
  prio: Priority;
  desc?: string;
  due?: number;
  time?: string;
  done?: boolean;
  daily?: boolean;
  /** Itens iniciados por "x " já vêm marcados */
  checklist?: string[];
}

const SEED: { name: string; icon: string; color: string; tasks: TaskSeed[] }[] = [
  {
    name: 'Faculdade',
    icon: 'graduation-cap',
    color: '#38bdf8',
    tasks: [
      {
        title: 'Entregar trabalho de Banco de Dados',
        prio: 'high',
        due: 0,
        time: '23:59:00',
        desc: 'Enviar em PDF pelo portal.\nConferir a capa e as referências antes.',
        checklist: ['x Montar o diagrama', 'x Escrever as consultas', 'Revisar o texto', 'Exportar em PDF'],
      },
      { title: 'Lista de exercícios de Cálculo', prio: 'medium', due: -1 },
      { title: 'Estudar para a prova de Redes', prio: 'high', due: 4, time: '19:00:00', checklist: ['Capítulo 3', 'Capítulo 4', 'Prova antiga'] },
      { title: 'Pesquisar temas para o TCC', prio: 'low' },
      { title: 'Renovar livro da biblioteca', prio: 'low', due: -3, done: true },
      { title: 'Formar grupo do seminário', prio: 'medium', done: true },
    ],
  },
  {
    name: 'Casa',
    icon: 'house',
    color: '#b9a6ff',
    tasks: [
      { title: 'Pagar a conta de luz', prio: 'high', due: 1 },
      { title: 'Compras da semana', prio: 'medium', due: 2, checklist: ['x Arroz', 'Café', 'Frutas', 'Detergente'] },
      { title: 'Lavar a louça', prio: 'medium', daily: true },
      { title: 'Arrumar a cama', prio: 'low', daily: true, done: true },
      { title: 'Trocar a lâmpada da cozinha', prio: 'low', done: true },
    ],
  },
  {
    name: 'Projetos',
    icon: 'briefcase',
    color: '#fb923c',
    tasks: [
      { title: 'Aprovar o visual do app', prio: 'high', due: 0 },
      { title: 'Atualizar o portfólio', prio: 'medium', due: 10 },
    ],
  },
  {
    name: 'Saúde',
    icon: 'dumbbell',
    color: '#4fd1a5',
    tasks: [
      { title: 'Marcar dentista', prio: 'medium', done: true },
      { title: 'Comprar tênis de corrida', prio: 'low', done: true },
    ],
  },
  { name: 'Ideias', icon: 'lightbulb', color: '#ffc861', tasks: [] },
];

export function emptyDb(): DemoDb {
  const now = new Date().toISOString();
  return {
    profiles: [{ id: DEMO_USER.id, display_name: '', created_at: now, updated_at: now }],
    folders: [],
    tasks: [],
    subtasks: [],
  };
}

export function sampleDb(): DemoDb {
  const db = emptyDb();
  db.profiles[0].display_name = 'Ana';
  // Cada registro recebe um horário próprio, para "Mais recentes" ter uma ordem definida
  let clock = Date.now() - 86_400_000;
  const base = () => {
    const at = new Date((clock += 60_000)).toISOString();
    return { id: uuid(), user_id: DEMO_USER.id, created_at: at, updated_at: at };
  };

  SEED.forEach(({ name, icon, color, tasks }) => {
    const folder: Folder = { ...base(), name, icon, color, position: 0 };
    db.folders.push(folder);
    tasks.forEach((t) => {
      const row = base();
      db.tasks.push({
        ...row,
        folder_id: folder.id,
        title: t.title,
        description: t.desc ?? null,
        priority: t.prio,
        due_date: t.due === undefined ? null : day(t.due),
        due_time: t.time ?? null,
        daily: Boolean(t.daily),
        completed: Boolean(t.done),
        // As diárias de exemplo foram marcadas há 2 horas
        completed_at: t.done ? (t.daily ? new Date(Date.now() - 2 * 3_600_000).toISOString() : row.created_at) : null,
        position: 0,
      });
      t.checklist?.forEach((item, position) => {
        const completed = item.startsWith('x ');
        const sub = base();
        db.subtasks.push({
          ...sub,
          task_id: row.id,
          title: completed ? item.slice(2) : item,
          completed,
          completed_at: completed ? sub.created_at : null,
          position,
        });
      });
    });
  });
  return db;
}
