import type { TaskStatus } from '../api'

const LABELS: Record<Exclude<TaskStatus, 'done' | 'none'>, string> = {
  overdue: 'Overdue',
  today: 'Due today',
  upcoming: 'Upcoming',
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  if (status === 'done' || status === 'none') return null

  return <span className={`badge badge--${status}`}>{LABELS[status]}</span>
}
