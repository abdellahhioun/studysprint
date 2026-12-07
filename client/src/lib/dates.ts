import type { TaskStatus } from '../api'

/** Calendar day of `now` in the browser's timezone, as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Mirror of the API's status rule so the badge stays correct while the page is
 * open. Compare local calendar days: parsing a due date as an instant puts it
 * at UTC midnight, which is 01:00 in Paris and marked today's tasks overdue.
 */
export function taskStatus(
  dueDate: string | null,
  done: boolean,
  now: Date = new Date(),
): TaskStatus {
  if (done) return 'done'
  if (!dueDate) return 'none'

  const today = todayIso(now)
  if (dueDate === today) return 'today'
  return dueDate < today ? 'overdue' : 'upcoming'
}

/** Short human label for a due date, e.g. "Today", "Tomorrow", "12 Mar". */
export function formatDueDate(dueDate: string, now: Date = new Date()): string {
  if (dueDate === todayIso(now)) return 'Today'

  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (dueDate === todayIso(tomorrow)) return 'Tomorrow'

  return new Date(`${dueDate}T12:00:00Z`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  })
}
