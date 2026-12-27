/** Converte 'YYYY-MM-DD' em Date no fuso local (evita o deslocamento de UTC) */
export function parseLocalDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** '14:30:00' → '14:30' */
export function formatTime(value: string | null): string | null {
  return value ? value.slice(0, 5) : null;
}

/** Texto curto para o prazo: "Hoje", "Amanhã", "Ontem", "12 dez" */
export function formatDueDate(value: string): string {
  const date = parseLocalDate(value);
  const diffDays = Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);
  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Amanhã';
  if (diffDays === -1) return 'Ontem';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date
    .toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
    .replace('.', '');
}

export function isOverdue(dueDate: string | null, dueTime: string | null): boolean {
  if (!dueDate) return false;
  const date = parseLocalDate(dueDate);
  if (dueTime) {
    const [h, min] = dueTime.split(':').map(Number);
    date.setHours(h, min, 0, 0);
    return date.getTime() < Date.now();
  }
  return startOfDay(date).getTime() < startOfDay(new Date()).getTime();
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Boa noite';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function formatLongDate(date = new Date()): string {
  const text = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
