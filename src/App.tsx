import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  BrainCircuit,
  Check,
  CheckCircle2,
  Download,
  RotateCcw,
  TableProperties,
} from 'lucide-react'
import {
  checkCorrectness,
  generateTable,
  neuron,
  thresholdFor,
  thresholdRange,
  type LogicFunction,
} from './lib/neuron'
import './App.css'

const FUNCTION_COPY: Record<LogicFunction, { name: string; symbol: string; rule: string }> = {
  AND: { name: 'Логическое И', symbol: 'AND', rule: 'Активен только когда все входы равны 1' },
  OR: { name: 'Логическое ИЛИ', symbol: 'OR', rule: 'Активен когда хотя бы один вход равен 1' },
}

function GeometryPlot({ func }: { func: LogicFunction }) {
  const theta = thresholdFor(2, func)
  const points = [
    { x: 0, y: 0, label: '00' },
    { x: 0, y: 1, label: '01' },
    { x: 1, y: 0, label: '10' },
    { x: 1, y: 1, label: '11' },
  ]
  const toSvgX = (x: number) => 58 + x * 112
  const toSvgY = (y: number) => 250 - y * 92

  return (
    <div className="plot-wrap">
      <svg className="geometry-plot" viewBox="0 0 360 310" role="img" aria-label={`Геометрическая интерпретация функции ${func}: разделяющая прямая x₁ + x₂ = ${theta}`}>
        <defs>
          <pattern id="grid" width="28" height="23" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 23" fill="none" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect x="58" y="34" width="252" height="216" className="plot-grid" fill="url(#grid)" />
        <line x1="58" y1="250" x2="320" y2="250" className="plot-axis" />
        <line x1="58" y1="250" x2="58" y2="24" className="plot-axis" />
        <path d="M320 250l-7-4v8zM58 24l-4 7h8z" className="plot-axis-arrow" />
        <text x="325" y="256" className="plot-label">x₁</text>
        <text x="48" y="20" className="plot-label">x₂</text>
        {[0, 1, 2].map((tick) => (
          <g key={`tick-${tick}`}>
            <text x={toSvgX(tick)} y="270" textAnchor="middle" className="plot-tick">{tick}</text>
            <text x="42" y={toSvgY(tick) + 4} textAnchor="end" className="plot-tick">{tick}</text>
          </g>
        ))}
        <line
          x1={toSvgX(theta)}
          y1={toSvgY(0)}
          x2={toSvgX(0)}
          y2={toSvgY(theta)}
          className="decision-line"
        />
        <text x={theta === 2 ? 211 : 150} y={theta === 2 ? 70 : 152} className="line-label">x₁ + x₂ = {theta}</text>
        {points.map((point) => {
          const active = func === 'AND' ? point.x + point.y === 2 : point.x + point.y >= 1
          return (
            <g key={point.label} className={active ? 'point point-active' : 'point'}>
              <circle cx={toSvgX(point.x)} cy={toSvgY(point.y)} r="10" />
              <text x={toSvgX(point.x) + 15} y={toSvgY(point.y) - 12}>{point.label}</text>
            </g>
          )
        })}
      </svg>
      <div className="plot-legend">
        <span><i className="legend-dot active" /> Класс 1</span>
        <span><i className="legend-dot" /> Класс 0</span>
        <span><i className="legend-line" /> Граница S = θ</span>
      </div>
    </div>
  )
}

function NeuronDiagram({ inputs, func, threshold, sum, output }: { inputs: number[]; func: LogicFunction; threshold: number; sum: number; output: number }) {
  const visibleInputs = inputs.length > 5 ? [...inputs.slice(0, 4), -1, inputs[inputs.length - 1]] : inputs
  return (
    <div className="neuron-diagram" aria-label="Схема прохождения сигнала через нейрон">
      <div className="diagram-inputs">
        {visibleInputs.map((value, index) => value === -1 ? (
          <div className="diagram-ellipsis" key="ellipsis">⋮<small>ещё {inputs.length - 5}</small></div>
        ) : (
          <div className="diagram-input" key={`${index}-${value}`}>
            <span className={value === 1 ? 'input-node on' : 'input-node'}>x<sub>{index + 1}</sub></span>
            <span className="weight-label">w = 1</span>
            <span className={value === 1 ? 'signal-line on' : 'signal-line'} />
          </div>
        ))}
      </div>
      <div className="sum-node">
        <span>Σ</span>
        <small>S = {sum}</small>
      </div>
      <div className="activation-node">
        <ArrowRight className="diagram-arrow" size={20} aria-hidden="true" />
        <div>
          <small>Функция активации</small>
          <strong>S ≥ θ</strong>
          <span>{sum} ≥ {threshold}</span>
        </div>
        <ArrowRight className="diagram-arrow" size={20} aria-hidden="true" />
      </div>
      <div className={output === 1 ? 'output-node active' : 'output-node'}>
        <small>Выход {FUNCTION_COPY[func].symbol}</small>
        <strong>y = {output}</strong>
        <span>{output === 1 ? 'Нейрон активен' : 'Нейрон не активен'}</span>
      </div>
    </div>
  )
}

export default function App() {
  const [func, setFunc] = useState<LogicFunction>('AND')
  const [n, setN] = useState(2)
  const [nDraft, setNDraft] = useState('2')
  const [nError, setNError] = useState('')
  const [inputs, setInputs] = useState<number[]>([0, 0])
  const [showTable, setShowTable] = useState(true)
  const [checkResult, setCheckResult] = useState<ReturnType<typeof checkCorrectness> | null>(null)

  const threshold = thresholdFor(n, func)
  const range = thresholdRange(n, func)
  const result = neuron(inputs, threshold)
  const rows = useMemo(() => generateTable(n, threshold, func), [n, threshold, func])

  const changeFunction = (next: LogicFunction) => {
    setFunc(next)
    setCheckResult(null)
  }

  const changeN = (value: string) => {
    setNDraft(value)
    const parsed = Number(value)
    if (!Number.isInteger(parsed) || parsed < 2 || parsed > 10) {
      setNError('Введите целое число от 2 до 10.')
      return
    }
    setNError('')
    setN(parsed)
    setInputs(Array(parsed).fill(0))
    setCheckResult(null)
  }

  const toggleInput = (index: number) => {
    setInputs((current) => current.map((value, i) => i === index ? (value === 1 ? 0 : 1) : value))
  }

  const fillInputs = (value: number) => setInputs(Array(n).fill(value))

  const downloadCsv = () => {
    const header = [...inputs.map((_, i) => `x${i + 1}`), 'S', 'theta', 'y', 'expected', 'correct']
    const lines = rows.map((row) => [...row.inputs, row.sum, row.threshold, row.output, row.expected, row.correct ? 1 : 0].join(','))
    const blob = new Blob(['\uFEFF' + [header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `neuron-${func.toLowerCase()}-${n}-inputs.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <nav className="topbar" aria-label="Основная навигация">
          <a className="brand" href="#top" aria-label="Нейрон — к началу страницы">
            <span className="brand-mark"><BrainCircuit size={22} /></span>
            <span>NEURON<span className="brand-dot">.</span>LAB</span>
          </a>
          <div className="nav-links">
            <a href="#laboratory">Лаборатория</a>
            <a href="#analysis">Анализ порога</a>
            <a href="#theory">Теория</a>
          </div>
          <span className="course-badge">Нейронные сети · 2026</span>
        </nav>

        <div className="hero-content" id="top">
          <div>
            <p className="eyebrow">Лабораторная работа № 1</p>
            <h1>Нейрон<br />МакКаллока–Питтса</h1>
            <p className="hero-lead">Исследуйте, как один порог превращает взвешенную сумму бинарных сигналов в логические функции И и ИЛИ.</p>
            <a className="hero-cta" href="#laboratory">Запустить эксперимент <ArrowDown size={18} /></a>
          </div>
          <div className="hero-formula" aria-label="Математическая модель нейрона">
            <div className="formula-top"><span>Модель нейрона</span><span>wᵢ = 1</span></div>
            <div className="formula-main">S = <span>Σ</span> xᵢ</div>
            <div className="formula-rule">
              <span>y = 1,</span><span>если S ≥ θ</span>
              <span>y = 0,</span><span>если S &lt; θ</span>
            </div>
            <p>Единичные веса · ручной подбор порога · бинарный выход</p>
          </div>
        </div>
      </header>

      <main>
        <section className="lab-section" id="laboratory">
          <div className="section-heading">
            <div>
              <p className="section-index">01 / Эксперимент</p>
              <h2>Соберите свой нейрон</h2>
            </div>
            <p>Выберите функцию и входные сигналы. Порог и результат пересчитываются автоматически.</p>
          </div>

          <div className="workspace">
            <aside className="control-panel">
              <div className="control-block">
                <div className="control-label"><span>1</span><label>Логическая функция</label></div>
                <div className="function-switch" role="group" aria-label="Выбор логической функции">
                  {(['AND', 'OR'] as LogicFunction[]).map((item) => (
                    <button key={item} className={func === item ? 'selected' : ''} onClick={() => changeFunction(item)} aria-pressed={func === item}>
                      <strong>{FUNCTION_COPY[item].symbol}</strong>
                      <span>{item === 'AND' ? 'И' : 'ИЛИ'}</span>
                      {func === item && <Check size={16} />}
                    </button>
                  ))}
                </div>
                <p className="control-hint">{FUNCTION_COPY[func].rule}</p>
              </div>

              <div className="control-block">
                <div className="control-label"><span>2</span><label htmlFor="input-count">Количество входов n</label></div>
                <div className="number-control">
                  <input id="input-count" type="number" min="2" max="10" step="1" value={nDraft} onChange={(event) => changeN(event.target.value)} aria-describedby={nError ? 'n-error' : 'n-hint'} />
                  <div className="number-presets">
                    {[2, 3, 4].map((value) => <button key={value} className={n === value ? 'active' : ''} onClick={() => changeN(String(value))}>{value}</button>)}
                  </div>
                </div>
                {nError ? <p className="field-error" id="n-error" role="alert">{nError}</p> : <p className="control-hint" id="n-hint">Целое n от 2 до 10 · таблица содержит {2 ** n} строк</p>}
              </div>

              <div className="threshold-display">
                <div><span>Порог установлен автоматически</span><strong>θ = {threshold}</strong></div>
                <span className="range-pill">{range.label}</span>
              </div>

              <div className="control-block signals-block">
                <div className="control-label"><span>3</span><label>Входные сигналы</label></div>
                <div className="signal-grid">
                  {inputs.map((value, index) => (
                    <button key={index} className={value === 1 ? 'signal-toggle on' : 'signal-toggle'} onClick={() => toggleInput(index)} aria-pressed={value === 1} aria-label={`Вход x${index + 1}: ${value}. Нажмите, чтобы переключить`}>
                      <span>x<sub>{index + 1}</sub></span><strong>{value}</strong>
                    </button>
                  ))}
                </div>
                <div className="signal-actions">
                  <button onClick={() => fillInputs(0)}><RotateCcw size={14} /> Все 0</button>
                  <button onClick={() => fillInputs(1)}>Все 1 <ArrowRight size={14} /></button>
                </div>
              </div>
            </aside>

            <div className="visual-panel">
              <div className="visual-heading">
                <div><span className="live-dot" /> Схема в реальном времени</div>
                <span>{FUNCTION_COPY[func].name}</span>
              </div>
              <NeuronDiagram inputs={inputs} func={func} threshold={threshold} sum={result.sum} output={result.output} />
              <div className="result-strip" aria-live="polite">
                <div><span>Взвешенная сумма</span><strong>S = {result.sum}</strong></div>
                <div><span>Условие активации</span><strong>{result.sum} ≥ {threshold} — {result.output ? 'да' : 'нет'}</strong></div>
                <div className={result.output ? 'result-value active' : 'result-value'}><span>Результат</span><strong>y = {result.output}</strong></div>
              </div>
            </div>
          </div>

          <div className="table-panel">
            <div className="table-toolbar">
              <div>
                <TableProperties size={21} />
                <div><h3>Таблица истинности</h3><p>Все комбинации входов и проверка с эталоном</p></div>
              </div>
              <div className="table-actions">
                {showTable && <button className="button-secondary" onClick={downloadCsv}><Download size={16} /> Скачать CSV</button>}
                <button className="button-secondary" onClick={() => setShowTable((value) => !value)} aria-expanded={showTable} aria-controls="truth-table">{showTable ? 'Скрыть таблицу' : 'Показать таблицу'}</button>
                <button className="button-primary" onClick={() => setCheckResult(checkCorrectness(n, threshold, func))}><CheckCircle2 size={17} /> Проверить всё</button>
              </div>
            </div>
            {checkResult && (
              <div className={checkResult.correct ? 'check-banner success' : 'check-banner error'} role="status">
                <CheckCircle2 size={20} />
                <div><strong>{checkResult.correct ? 'Нейрон работает корректно' : 'Обнаружены расхождения'}</strong><span>Пройдено {checkResult.passed} из {checkResult.total} комбинаций для функции {func} при n = {n}.</span></div>
              </div>
            )}
            {showTable ? (
              <div className="table-scroll" id="truth-table">
                <table>
                  <thead><tr>{inputs.map((_, i) => <th key={i}>x<sub>{i + 1}</sub></th>)}<th>S = Σxᵢ</th><th>S ≥ θ = {threshold}?</th><th>y ({func})</th><th>Эталон</th><th>Верно?</th></tr></thead>
                  <tbody>{rows.map((row, index) => (
                    <tr key={index} className={row.output === 1 ? 'row-active' : ''}>
                      {row.inputs.map((value, i) => <td key={i}>{value}</td>)}
                      <td><strong>{row.sum}</strong></td>
                      <td>{row.sum >= row.threshold ? 'Да' : 'Нет'}</td>
                      <td><span className={row.output === 1 ? 'output-chip active' : 'output-chip'}>{row.output}</span></td>
                      <td>{row.expected}</td>
                      <td><span className="correct-mark" aria-label={row.correct ? 'Верно' : 'Ошибка'}>{row.correct ? '✓' : '×'}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="table-hidden">Таблица скрыта. Ручной расчёт и полная проверка остаются доступны.</div>}
          </div>
        </section>

        <section className="analysis-section" id="analysis">
          <div className="section-heading light">
            <div><p className="section-index">02 / Обоснование</p><h2>Почему именно такой порог?</h2></div>
            <p>Граница проходит между максимальной суммой неактивного набора и минимальной суммой активного.</p>
          </div>
          <div className="analysis-grid">
            <article className="threshold-proof">
              <div className="proof-header"><span>Аналитический вывод</span><strong>{func} · n = {n}</strong></div>
              {func === 'AND' ? (
                <div className="proof-steps">
                  <div><span className="proof-number">01</span><p>Только набор из всех единиц должен активировать нейрон: <strong>S = n = {n} ≥ θ</strong>, поэтому <strong>θ ≤ {n}</strong>.</p></div>
                  <div><span className="proof-number">02</span><p>Максимальная сумма среди остальных наборов равна {n - 1}: <strong>S = n − 1 = {n - 1} &lt; θ</strong>, поэтому <strong>θ &gt; {n - 1}</strong>.</p></div>
                </div>
              ) : (
                <div className="proof-steps">
                  <div><span className="proof-number">01</span><p>Нулевой набор не должен активировать нейрон: <strong>S = 0 &lt; θ</strong>, поэтому <strong>θ &gt; 0</strong>.</p></div>
                  <div><span className="proof-number">02</span><p>Одна единица уже должна активировать нейрон: <strong>S = 1 ≥ θ</strong>, поэтому <strong>θ ≤ 1</strong>.</p></div>
                </div>
              )}
              <div className="range-result"><span>Допустимый диапазон</span><strong>{range.label}</strong><small>Стандартный выбор: θ = {threshold}</small></div>
              <div className="wrong-threshold">
                <strong>Проверка границ</strong>
                <p>{func === 'AND' ? `При θ = ${n - 1} набор с суммой ${n - 1} ошибочно даст y = 1. При θ > ${n} даже все единицы не активируют нейрон.` : 'При θ = 0 нулевой набор ошибочно даст y = 1. При θ > 1 набор с одной единицей не активирует нейрон.'}</p>
              </div>
            </article>
            <article className="geometry-card">
              <div className="proof-header"><span>Геометрическая интерпретация</span><strong>n = 2</strong></div>
              <GeometryPlot func={func} />
              <p className="geometry-note">Точки на границе относятся к классу 1, потому что активация использует условие <strong>S ≥ θ</strong>.{n > 2 ? ' Для n > 2 показана двумерная проекция принципа.' : ''}</p>
            </article>
          </div>
        </section>

        <section className="theory-section" id="theory">
          <div className="theory-title"><p className="section-index">03 / Теория</p><h2>От суммы — к решению</h2></div>
          <div className="theory-grid">
            <article><span>01</span><h3>Входы</h3><p>Каждый вход xᵢ принимает только значение 0 или 1. В этой лабораторной все синаптические веса равны единице.</p></article>
            <article><span>02</span><h3>Сумма</h3><p>Нейрон складывает входные сигналы: S = x₁ + x₂ + … + xₙ. Сумма принимает целые значения от 0 до n.</p></article>
            <article><span>03</span><h3>Активация</h3><p>Пороговая функция сравнивает S с θ. Равенства достаточно для активации: при S ≥ θ выход равен 1.</p></article>
            <article><span>04</span><h3>Ограничение</h3><p>Один нейрон разделяет пространство одной гиперплоскостью, поэтому не может реализовать нелинейно разделимую функцию XOR.</p></article>
          </div>
        </section>
      </main>

      <footer><span>NEURON.LAB</span><p>Программная реализация лабораторной работы № 1 · Модель МакКаллока–Питтса</p><a href="#top">Наверх ↑</a></footer>
    </div>
  )
}
