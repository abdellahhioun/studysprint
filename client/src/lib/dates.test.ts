import { describe, expect, it } from 'vitest'
import { formatDueDate, taskStatus, todayIso } from './dates'

/** Tests run with TZ=Europe/Paris (see the `test` script). */
describe('taskStatus', () => {
  const januaryAfternoon = new Date('2026-01-15T12:30:00Z')

  it('keeps a task due today as "today" after 13:00 local time', () => {
    expect(taskStatus('2026-01-15', false, januaryAfternoon)).toBe('today')
  })

  it('is "overdue" once the whole due day has passed', () => {
    expect(taskStatus('2026-01-14', false, januaryAfternoon)).toBe('overdue')
  })

  it('is "upcoming" for a later day', () => {
    expect(taskStatus('2026-01-16', false, januaryAfternoon)).toBe('upcoming')
  })
})

describe('todayIso', () => {
  it('uses the local calendar day, not the UTC one', () => {
    // 23:30Z on 15 January is already 00:30 on 16 January in Paris.
    expect(todayIso(new Date('2026-01-15T23:30:00Z'))).toBe('2026-01-16')
  })
})

describe('formatDueDate', () => {
  it('labels today and tomorrow', () => {
    expect(formatDueDate('2026-01-15', new Date('2026-01-15T09:00:00Z'))).toBe('Today')
    expect(formatDueDate('2026-01-16', new Date('2026-01-15T09:00:00Z'))).toBe('Tomorrow')
  })
})
