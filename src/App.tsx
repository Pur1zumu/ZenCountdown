import { type FormEvent, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'zen-countdown-target'
const SIZE_KEY = 'zen-countdown-size'

type DisplayUnit = {
  label: string
  value: string
}

function formatForInput(ts: number) {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatTargetLabel(ts: number) {
  return new Date(ts).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function buildUnits(targetTs: number, now: number, ended: boolean): DisplayUnit[] {
  const remaining = Math.max(0, targetTs - now)
  const totalSeconds = Math.floor(remaining / 1000)

  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60

  const units: DisplayUnit[] = []

  if (days >= 1) {
    units.push({ label: 'Days', value: String(days) })
    units.push({ label: 'Hours', value: String(hours).padStart(2, '0') })
    units.push({ label: 'Minutes', value: String(minutes).padStart(2, '0') })
    units.push({ label: 'Seconds', value: String(seconds).padStart(2, '0') })
  } else if (hours >= 1) {
    units.push({ label: 'Hours', value: String(hours).padStart(2, '0') })
    units.push({ label: 'Minutes', value: String(minutes).padStart(2, '0') })
    units.push({ label: 'Seconds', value: String(seconds).padStart(2, '0') })
  } else {
    units.push({ label: 'Minutes', value: String(minutes).padStart(2, '0') })
    units.push({ label: 'Seconds', value: String(seconds).padStart(2, '0') })
  }

  if (ended) {
    return units.map((u, idx) => ({
      ...u,
      value: idx === units.length - 1 ? '00' : u.value.padStart(2, '0'),
    }))
  }

  return units
}

function App() {
  const [targetTs, setTargetTs] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [inputValue, setInputValue] = useState('')
  const [ended, setEnded] = useState(false)
  const [showSizeControl, setShowSizeControl] = useState(false)
  const [digitScale, setDigitScale] = useState(() => {
    const stored = localStorage.getItem(SIZE_KEY)
    const parsed = stored ? Number(stored) : NaN
    if (!Number.isNaN(parsed) && parsed >= 0.85 && parsed <= 1.25) return parsed
    return 1
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const storedTarget = localStorage.getItem(STORAGE_KEY)
    if (storedTarget) {
      const parsed = Number(storedTarget)
      if (!Number.isNaN(parsed)) {
        setTargetTs(parsed)
        setInputValue(formatForInput(parsed))
        setEnded(Date.now() >= parsed)
      }
    }
  }, [])

  useEffect(() => {
    if (targetTs) {
      localStorage.setItem(STORAGE_KEY, String(targetTs))
    }
  }, [targetTs])

  useEffect(() => {
    localStorage.setItem(SIZE_KEY, String(digitScale))
  }, [digitScale])

  useEffect(() => {
    if (targetTs === null || ended) return

    const id = setInterval(() => {
      const current = Date.now()
      if (targetTs - current <= 0) {
        setEnded(true)
        setNow(targetTs)
        return
      }
      setNow(current)
    }, 500)

    return () => clearInterval(id)
  }, [targetTs, ended])

  useEffect(() => {
    if (targetTs !== null || inputValue) return
    const d = new Date()
    d.setMinutes(d.getMinutes() + 5)
    d.setSeconds(0, 0)
    setInputValue(formatForInput(d.getTime()))
  }, [targetTs, inputValue])

  const units = useMemo(() => {
    if (targetTs === null) return []
    return buildUnits(targetTs, now, ended)
  }, [targetTs, now, ended])

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!inputValue) return

    const next = new Date(inputValue)
    const ts = next.getTime()

    if (Number.isNaN(ts)) {
      setError('请输入有效时间')
      return
    }

    if (ts <= Date.now()) {
      setError('请选择未来时间')
      return
    }

    setError(null)
    setEnded(false)
    setNow(Date.now())
    setTargetTs(ts)
  }

  const handleReset = () => {
    setTargetTs(null)
    setEnded(false)
    setError(null)
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div className="relative flex min-h-[92vh] items-center justify-center px-5 py-12 md:px-8 md:py-14 lg:px-12 lg:py-16">
      {targetTs !== null && (
        <button
          type="button"
          onClick={handleReset}
          className="absolute right-6 top-6 rounded-full border border-slate-700/60 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.3em] text-slate-200/80 opacity-60 backdrop-blur transition hover:border-slate-500 hover:text-white hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 md:right-12 md:top-10"
          aria-label="Reset countdown"
        >
          Reset
        </button>
      )}

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-16 text-center md:gap-18">
        <div className="flex w-full max-w-3xl flex-col items-center gap-4 md:gap-5">
          <div className="text-[11px] uppercase tracking-[0.42em] text-slate-500">Zen Countdown</div>
          {targetTs ? (
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-slate-200/90">
              <span className="text-slate-400/90">目标 • {formatTargetLabel(targetTs)}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-300/90">
              <p className="max-w-xl text-base">设定未来时刻，ZenCountdown 将自动保存与恢复</p>
              <p className="text-sm text-slate-500">无需重复输入，保持全屏专注</p>
            </div>
          )}
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <div className="h-px w-32 rounded-full bg-slate-800/80" />
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSizeControl((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-slate-800/70 bg-slate-950/70 px-3 py-1.5 text-[11px] uppercase tracking-[0.24em] text-slate-200 transition hover:border-slate-600 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                {showSizeControl ? '收起大小' : '调整大小'}
              </button>
              {showSizeControl && (
                <div className="flex items-center gap-3 rounded-2xl border border-slate-800/70 bg-slate-950/70 px-3.5 py-3 text-[11px] uppercase tracking-[0.22em] shadow-[0_14px_70px_-60px_rgba(0,0,0,1)]">
                  <span className="text-slate-500">数字大小</span>
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={digitScale}
                    onChange={(e) => setDigitScale(Number(e.target.value))}
                    className="h-1.5 w-32 cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-300"
                    aria-label="调整数字大小"
                  />
                  <span className="text-slate-300">{Math.round(digitScale * 100)}%</span>
                </div>
              )}
            </div>
            <div className="h-px w-32 rounded-full bg-slate-800/80" />
          </div>
        </div>

        {targetTs === null ? (
          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-xl flex-col gap-6 rounded-3xl border border-slate-800/70 bg-slate-950/70 p-8 shadow-[0_20px_90px_-55px_rgba(0,0,0,1)] backdrop-blur ring-1 ring-white/5"
          >
            <label className="flex flex-col gap-2 text-left text-sm text-slate-200">
              <span className="text-[11px] uppercase tracking-[0.32em] text-slate-500">
                目标时间 (精确到分钟)
              </span>
              <input
                type="datetime-local"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                step={60}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3.5 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400/80 focus:ring-2 focus:ring-sky-500/20"
                required
              />
            </label>
            {error && (
              <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-sky-200 to-sky-100 px-5 py-3.5 text-sm font-semibold uppercase tracking-[0.22em] text-slate-900 shadow-[0_14px_70px_-45px_rgba(56,189,248,0.85)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_90px_-50px_rgba(56,189,248,0.95)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              Start
            </button>
          </form>
        ) : (
          <div
            className={`flex w-full max-w-6xl flex-col items-center gap-11 rounded-[32px] bg-slate-950/60 px-8 py-14 shadow-[0_26px_110px_-65px_rgba(0,0,0,1)] backdrop-blur ${
              ended
                ? 'border border-amber-400/30 ring-amber-300/10'
                : 'border border-slate-800/70 ring-white/5'
            }`}
          >
            <div className="flex flex-wrap items-baseline justify-center gap-7 sm:gap-9 md:gap-10">
              {units.map((unit) => (
                <div key={unit.label} className="flex flex-col items-center gap-2.5">
                  <div
                    className="font-mono leading-none tracking-tight text-white tabular-nums [font-size:calc(var(--digit-scale,1)*clamp(3.8rem,7.2vw,7.5rem))]"
                    style={{ ['--digit-scale' as string]: digitScale }}
                  >
                    {unit.value}
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.32em] text-slate-500">{unit.label}</div>
                </div>
              ))}
            </div>
            {ended && (
              <div className="rounded-full border border-slate-800/80 bg-slate-900/60 px-4 py-2 text-sm text-slate-200/90 backdrop-blur">
                静默结束，可点击右上角 Reset 重新设定
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
