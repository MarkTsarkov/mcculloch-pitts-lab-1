export type LogicFunction = 'AND' | 'OR'

export interface NeuronResult {
  sum: number
  output: 0 | 1
}

export interface TableRow {
  inputs: number[]
  sum: number
  threshold: number
  output: 0 | 1
  expected: 0 | 1
  correct: boolean
}

function validateInputs(inputs: number[]): void {
  if (!Array.isArray(inputs) || inputs.length === 0) {
    throw new Error('Inputs must be a non-empty array of bits.')
  }

  if (inputs.some((input) => input !== 0 && input !== 1)) {
    throw new Error('Every input must be strictly 0 or 1.')
  }
}

function validateThreshold(threshold: number): void {
  if (!Number.isFinite(threshold)) {
    throw new Error('Threshold must be a finite number.')
  }
}

function validateN(n: number): void {
  if (!Number.isInteger(n) || n < 2) {
    throw new Error('n must be an integer greater than or equal to 2.')
  }
}

function validateLogicFunction(func: LogicFunction): void {
  if (func !== 'AND' && func !== 'OR') {
    throw new Error('Logic function must be AND or OR.')
  }
}

export function neuron(inputs: number[], threshold: number): NeuronResult {
  validateInputs(inputs)
  validateThreshold(threshold)

  const sum = inputs.reduce((total, input) => total + input, 0)
  return {
    sum,
    output: sum >= threshold ? 1 : 0,
  }
}

export function expectedOutput(inputs: number[], func: LogicFunction): 0 | 1 {
  validateInputs(inputs)
  validateLogicFunction(func)

  if (func === 'AND') {
    return inputs.every((input) => input === 1) ? 1 : 0
  }

  return inputs.some((input) => input === 1) ? 1 : 0
}

export function thresholdFor(n: number, func: LogicFunction): number {
  validateN(n)
  validateLogicFunction(func)
  return func === 'AND' ? n : 1
}

export function thresholdRange(
  n: number,
  func: LogicFunction,
): { minExclusive: number; maxInclusive: number; label: string } {
  validateN(n)
  validateLogicFunction(func)

  if (func === 'AND') {
    return {
      minExclusive: n - 1,
      maxInclusive: n,
      label: `${n - 1} < θ ≤ ${n}`,
    }
  }

  return {
    minExclusive: 0,
    maxInclusive: 1,
    label: '0 < θ ≤ 1',
  }
}

export function generateTable(
  n: number,
  threshold: number,
  func: LogicFunction,
): TableRow[] {
  validateN(n)
  validateThreshold(threshold)
  validateLogicFunction(func)

  const total = 2 ** n
  const rows: TableRow[] = []

  for (let value = 0; value < total; value += 1) {
    const inputs = Array.from({ length: n }, (_, index) => {
      const divisor = 2 ** (n - index - 1)
      return Math.floor(value / divisor) % 2
    })
    const { sum, output } = neuron(inputs, threshold)
    const expected = expectedOutput(inputs, func)

    rows.push({
      inputs,
      sum,
      threshold,
      output,
      expected,
      correct: output === expected,
    })
  }

  return rows
}

export function checkCorrectness(
  n: number,
  threshold: number,
  func: LogicFunction,
): { correct: boolean; total: number; passed: number; rows: TableRow[] } {
  const rows = generateTable(n, threshold, func)
  const passed = rows.filter((row) => row.correct).length

  return {
    correct: passed === rows.length,
    total: rows.length,
    passed,
    rows,
  }
}
