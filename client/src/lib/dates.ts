/**
 * Calendar-day helpers for the task UI. The overdue/today/upcoming rule lives
 * on the API only (`server/src/services/tasksService.ts`) — the client renders
 * the `status` field it receives, so there is a single source of truth.
 */

/** Calendar day of `now` in the browser's timezone, as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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
