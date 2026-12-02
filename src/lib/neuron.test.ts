import { describe, expect, it } from 'vitest'

import {
  checkCorrectness,
  expectedOutput,
  generateTable,
  neuron,
  thresholdFor,
  thresholdRange,
  type LogicFunction,
} from './neuron'

const functions: LogicFunction[] = ['AND', 'OR']

describe('neuron', () => {
  it('calculates the weighted sum and applies the threshold', () => {
    expect(neuron([1, 0, 1], 2)).toEqual({ sum: 2, output: 1 })
    expect(neuron([1, 0, 0], 2)).toEqual({ sum: 1, output: 0 })
  })

  it('returns 1 when the sum is exactly equal to the threshold', () => {
    expect(neuron([1, 1, 0], 2).output).toBe(1)
    expect(neuron([0, 0, 0], 0).output).toBe(1)
  })

  it('rejects empty and non-binary inputs', () => {
    expect(() => neuron([], 1)).toThrow()

    for (const value of [-1, 0.5, 2, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => neuron([0, value], 1)).toThrow()
    }
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rejects non-finite threshold %s',
    (threshold) => {
      expect(() => neuron([0, 1], threshold)).toThrow()
    },
  )
})

describe('expectedOutput', () => {
  it.each([
    { func: 'AND' as const, expected: [0, 0, 0, 1] },
    { func: 'OR' as const, expected: [0, 1, 1, 1] },
  ])('implements $func for n = 2', ({ func, expected }) => {
    expect(generateTable(2, thresholdFor(2, func), func).map((row) => row.expected)).toEqual(
      expected,
    )
  })

  it.each([
    { func: 'AND' as const, expected: [0, 0, 0, 0, 0, 0, 0, 1] },
    { func: 'OR' as const, expected: [0, 1, 1, 1, 1, 1, 1, 1] },
  ])('implements $func for n = 3', ({ func, expected }) => {
    expect(generateTable(3, thresholdFor(3, func), func).map((row) => row.expected)).toEqual(
      expected,
    )
  })

  it('validates inputs and the logic function', () => {
    expect(() => expectedOutput([], 'AND')).toThrow()
    expect(() => expectedOutput([0, 2], 'OR')).toThrow()
    expect(() => expectedOutput([0, 1], 'XOR' as LogicFunction)).toThrow()
  })
})

describe('thresholdFor and thresholdRange', () => {
  it.each(functions)('returns the canonical %s threshold for n = 2 and n = 3', (func) => {
    expect(thresholdFor(2, func)).toBe(func === 'AND' ? 2 : 1)
    expect(thresholdFor(3, func)).toBe(func === 'AND' ? 3 : 1)
  })

  it('describes the AND range with concrete numbers', () => {
    expect(thresholdRange(2, 'AND')).toEqual({
      minExclusive: 1,
      maxInclusive: 2,
      label: '1 < θ ≤ 2',
    })
    expect(thresholdRange(3, 'AND')).toEqual({
      minExclusive: 2,
      maxInclusive: 3,
      label: '2 < θ ≤ 3',
    })
  })

  it.each([2, 3])('describes the OR range for n = %i', (n) => {
    expect(thresholdRange(n, 'OR')).toEqual({
      minExclusive: 0,
      maxInclusive: 1,
      label: '0 < θ ≤ 1',
    })
  })

  it.each([0, 1, -2, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid n = %s',
    (n) => {
      expect(() => thresholdFor(n, 'AND')).toThrow()
      expect(() => thresholdRange(n, 'OR')).toThrow()
      expect(() => generateTable(n, 1, 'OR')).toThrow()
    },
  )
})

describe('generateTable', () => {
  it.each(functions)('generates all binary rows for n = 2 and n = 3 for %s', (func) => {
    expect(generateTable(2, thresholdFor(2, func), func)).toHaveLength(4)
    expect(generateTable(3, thresholdFor(3, func), func)).toHaveLength(8)
  })

  it('uses standard binary order from 000 to 111', () => {
    expect(generateTable(3, 3, 'AND').map((row) => row.inputs)).toEqual([
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
      [0, 1, 1],
      [1, 0, 0],
      [1, 0, 1],
      [1, 1, 0],
      [1, 1, 1],
    ])
  })

  it('stores the sum, threshold, output, expectation, and correctness in each row', () => {
    expect(generateTable(2, 2, 'AND')[2]).toEqual({
      inputs: [1, 0],
      sum: 1,
      threshold: 2,
      output: 0,
      expected: 0,
      correct: true,
    })
  })

  it('rejects invalid thresholds and logic functions', () => {
    expect(() => generateTable(2, Number.NaN, 'AND')).toThrow()
    expect(() => generateTable(2, Number.POSITIVE_INFINITY, 'OR')).toThrow()
    expect(() => generateTable(2, 1, 'XOR' as LogicFunction)).toThrow()
  })
})

describe('checkCorrectness', () => {
  it.each([
    { n: 2, func: 'AND' as const },
    { n: 2, func: 'OR' as const },
    { n: 3, func: 'AND' as const },
    { n: 3, func: 'OR' as const },
  ])('passes every row for $func with n = $n and the canonical threshold', ({ n, func }) => {
    const result = checkCorrectness(n, thresholdFor(n, func), func)

    expect(result.correct).toBe(true)
    expect(result.total).toBe(2 ** n)
    expect(result.passed).toBe(result.total)
    expect(result.rows).toHaveLength(result.total)
    expect(result.rows.every((row) => row.correct)).toBe(true)
  })

  it.each([
    { n: 2, func: 'AND' as const, threshold: 1, passed: 2 },
    { n: 2, func: 'OR' as const, threshold: 2, passed: 2 },
    { n: 3, func: 'AND' as const, threshold: 2, passed: 5 },
    { n: 3, func: 'OR' as const, threshold: 2, passed: 5 },
  ])(
    'detects an incorrect threshold for $func with n = $n',
    ({ n, func, threshold, passed }) => {
      const result = checkCorrectness(n, threshold, func)

      expect(result.correct).toBe(false)
      expect(result.total).toBe(2 ** n)
      expect(result.passed).toBe(passed)
      expect(result.rows.filter((row) => row.correct)).toHaveLength(passed)
    },
  )
})
