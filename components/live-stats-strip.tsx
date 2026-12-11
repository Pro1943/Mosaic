'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { fetchLiveStats, type LiveStats } from '@/lib/mosaic/api'

type StatsState =
  | { status: 'loading' }
  | { status: 'hidden' }
  | { status: 'ready'; stats: LiveStats }

const DISPLAY_STATS = [
  { key: 'stories', label: 'Stories compared' },
  { key: 'outlets', label: 'Outlets covered' },
  { key: 'articles', label: 'Articles stored' },
  { key: 'claims', label: 'Claims compared' },
] as const

function AnimatedValue({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })
  const prefersReducedMotion = useReducedMotion()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!isInView) return
    if (prefersReducedMotion || value === 0) {
      setCount(value)
      return
    }

    const controls = animate(0, value, {
      duration: 1.1,
      ease: 'easeOut',
      onUpdate: (latest) => setCount(Math.round(latest)),
    })
    return () => controls.stop()
  }, [isInView, prefersReducedMotion, value])

  return <span ref={ref}>{count.toLocaleString('en-US')}</span>
}

export function LiveStatsStrip() {
  const [state, setState] = useState<StatsState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    void fetchLiveStats(controller.signal)
      .then((stats) => {
        const values = DISPLAY_STATS.map(({ key }) => stats[key])
        setState(values.some((value) => value === 0) ? { status: 'hidden' } : { status: 'ready', stats })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'hidden' })
      })

    return () => controller.abort()
  }, [])

  if (state.status === 'hidden') return null

  return (
    <section
      aria-label="Mosaic by the numbers"
      className="border-b border-border bg-card/40 py-10 md:py-14"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <p className="mb-7 text-center text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          By the numbers
        </p>
        <div className="grid grid-cols-2 gap-y-8 md:grid-cols-4 md:gap-y-0">
          {DISPLAY_STATS.map(({ key, label }) => (
            <div key={key} className="flex flex-col items-center text-center">
              {state.status === 'loading' ? (
                <div className="flex h-10 items-center" aria-hidden="true">
                  <div className="motion-safe:animate-pulse h-7 w-20 rounded-md bg-muted" />
                </div>
              ) : (
                <p className="font-serif text-3xl tracking-tight text-foreground md:text-4xl">
                  <AnimatedValue value={state.stats[key]} />
                </p>
              )}
              <p className="mt-2 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
