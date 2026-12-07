import { describe, expect, it } from 'vitest'
import { formatDueDate, todayIso } from './dates'

/** Tests run with TZ=Europe/Paris (see the `test` script). */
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

  it('formats other days without shifting them a day', () => {
    expect(formatDueDate('2026-03-12', new Date('2026-01-15T09:00:00Z'))).toMatch(/12/)
  })
})
