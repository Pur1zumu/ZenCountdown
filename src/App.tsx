import { type FormEvent, useEffect, useMemo, useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'

const STORAGE_KEY = 'zen-countdown-target'
const SIZE_KEY = 'zen-countdown-size'

type DisplayUnit = {
  label: string
  value: string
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
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [ended, setEnded] = useState(false)
  const [showSizeControl, setShowSizeControl] = useState(false)
  const [digitScale, setDigitScale] = useState(() => {
    const stored = localStorage.getItem(SIZE_KEY)
    const parsed = stored ? Number(stored) : NaN
    if (!Number.isNaN(parsed) && parsed >= 0.5 && parsed <= 2.0) return parsed
    return 1
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const storedTarget = localStorage.getItem(STORAGE_KEY)
    if (storedTarget) {
      const parsed = Number(storedTarget)
      if (!Number.isNaN(parsed)) {
        setTargetTs(parsed)
        setSelectedDate(new Date(parsed))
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
    if (targetTs !== null || selectedDate) return
    const d = new Date()
    d.setMinutes(d.getMinutes() + 5)
    d.setSeconds(0, 0)
    setSelectedDate(d)
  }, [targetTs, selectedDate])

  const units = useMemo(() => {
    if (targetTs === null) return []
    return buildUnits(targetTs, now, ended)
  }, [targetTs, now, ended])

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedDate) return

    const ts = selectedDate.getTime()

    if (Number.isNaN(ts)) {
      setError('Please enter a valid time')
      return
    }

    if (ts <= Date.now()) {
      setError('Please select a future time')
      return
    }

    setError(null)
    setEnded(false)
    setNow(Date.now())
    setTargetTs(ts)
  }

  const handleReset = () => {
    if (!window.confirm('Reset the countdown?')) return
    setTargetTs(null)
    setEnded(false)
    setError(null)
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-5 py-8 md:px-8 md:py-10">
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

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-8 text-center md:gap-10">
        <div className="flex w-full max-w-3xl flex-col items-center gap-3">
          <div className="text-[10px] font-medium uppercase tracking-[0.5em] text-slate-500/80">Zen Countdown</div>
          {targetTs && (
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
              <span className="text-slate-400/80">Target • {formatTargetLabel(targetTs)}</span>
              <button
                type="button"
                onClick={() => setShowSizeControl((v) => !v)}
                className="rounded-full border border-slate-700/50 bg-slate-900/50 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-400 transition hover:border-slate-600 hover:text-slate-300"
              >
                {showSizeControl ? 'Hide' : 'Size'}
              </button>
            </div>
          )}
          {showSizeControl && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-800/50 bg-slate-900/60 px-3 py-2 text-[10px] uppercase tracking-[0.2em]">
              <span className="text-slate-500">Size</span>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={digitScale}
                onChange={(e) => setDigitScale(Number(e.target.value))}
                className="h-1 w-24 cursor-pointer appearance-none rounded-full bg-slate-800 accent-slate-400"
                aria-label="Adjust digit size"
              />
              <span className="text-slate-400">{Math.round(digitScale * 100)}%</span>
            </div>
          )}
        </div>

        {targetTs === null ? (
          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-sm flex-col gap-3 rounded-xl border border-slate-800/40 bg-slate-900/40 p-5 backdrop-blur">
            <label className="flex flex-col gap-1 text-left">
              <span className="text-[10px] uppercase tracking-[0.3em] text-slate-500">
                Target Time
              </span>
              <DatePicker
                selected={selectedDate}
                onChange={(date) => setSelectedDate(date)}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={5}
                dateFormat="yyyy/MM/dd HH:mm"
                minDate={new Date()}
                placeholderText="Select date and time"
                className="w-full rounded-lg border border-slate-600/50 bg-slate-800/60 px-4 py-3.5 text-base text-white outline-none transition hover:border-slate-500 hover:bg-slate-800/80 focus:border-slate-500 focus:bg-slate-800/80 cursor-pointer"
                calendarClassName="zen-datepicker"
                wrapperClassName="w-full"
                popperClassName="zen-datepicker-popper"
              />
            </label>
            {error && (
              <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200/90">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="rounded-lg bg-slate-200 px-5 py-2.5 text-sm font-medium uppercase tracking-[0.2em] text-slate-900 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
            >
              Start
            </button>
          </form>
        ) : (
          <div
            className={`flex w-full max-w-4xl flex-col items-center gap-8 rounded-2xl bg-slate-900/50 px-6 py-10 backdrop-blur ${ended
              ? 'border border-amber-400/20'
              : 'border border-slate-800/50'
              }`}
          >
            <div className="flex flex-wrap items-baseline justify-center gap-7 sm:gap-9 md:gap-10">
              {units.map((unit) => (
                <div key={unit.label} className="flex flex-col items-center gap-2.5">
                  <div
                    className="font-mono leading-none tracking-tight text-white tabular-nums [font-size:calc(var(--digit-scale,1)*clamp(3.8rem,7.2vmin,7.5rem))]"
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
                Countdown ended. Click Reset to start over.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
