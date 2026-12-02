import { describe, expect, it } from 'vitest'
import { cx, dateParts, formatDate, formatWeekday, fullName, initials, yearLabel } from './format'

describe('format', () => {
  it('formate les dates en français', () => {
    expect(formatDate('2026-11-15')).toBe('15 novembre 2026')
    expect(formatDate('')).toBe('')
    expect(formatWeekday('2026-11-15')).toBe('dimanche 15 novembre')
    expect(dateParts('2026-11-05')).toEqual({ day: '5', month: 'nov.' })
  })

  it('formate les noms, initiales et années', () => {
    expect(fullName({ firstName: 'Alice', lastName: 'Martin' })).toBe('Alice Martin')
    expect(initials('Bureau des élèves')).toBe('BD')
    expect(yearLabel(1)).toBe('1re année')
    expect(yearLabel('3')).toBe('3e année')
  })

  it('cx ignore les classes vides', () => {
    expect(cx('a', false, null, 'b', '')).toBe('a b')
  })
})
