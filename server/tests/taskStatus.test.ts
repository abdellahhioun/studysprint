import { describe, expect, it } from 'vitest'
import { taskStatus } from '../src/services/tasksService.js'

/**
 * Tests run with TZ=Europe/Paris (see the `test` script). Paris is UTC+1 in
 * winter and UTC+2 in summer, so 12:30Z is 13:30 local in January.
 */
describe('taskStatus', () => {
  const januaryAfternoon = new Date('2026-01-15T12:30:00Z')

  it('keeps a task due today as "today" after 13:00 local time', () => {
    expect(taskStatus('2026-01-15', false, januaryAfternoon)).toBe('today')
  })

  it('keeps a task due today as "today" late in the evening', () => {
    expect(taskStatus('2026-01-15', false, new Date('2026-01-15T22:45:00Z'))).toBe('today')
  })

  it('keeps a task due today as "today" in summer time', () => {
    expect(taskStatus('2026-07-01', false, new Date('2026-07-01T20:30:00Z'))).toBe('today')
  })

  it('is "overdue" once the whole due day has passed', () => {
    expect(taskStatus('2026-01-14', false, januaryAfternoon)).toBe('overdue')
  })

  it('is "upcoming" for a later day', () => {
    expect(taskStatus('2026-01-16', false, januaryAfternoon)).toBe('upcoming')
  })

  it('reports "done" and "none" regardless of the date', () => {
    expect(taskStatus('2026-01-14', true, januaryAfternoon)).toBe('done')
    expect(taskStatus(null, false, januaryAfternoon)).toBe('none')
  })
})
