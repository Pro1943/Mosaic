'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ArrowLeft, ExternalLink, GitBranch, Info, Layers3, Percent } from 'lucide-react'
import type { ComparisonAnalysis, MosaicError, NarrativeAnalysis, TopicMeta } from '@/lib/mosaic/types'
import { getApiUrl } from '@/lib/mosaic/api'
import { ErrorPanel } from './mosaic-error'
import { Loader } from './ui/loader'
import CountUp from './ui/count-up'

type TopicResponse = {
  topic?: TopicMeta
  error?: MosaicError
}

type ComparisonResponse = {
  comparison?: ComparisonAnalysis
  enrichmentMode?: 'fulltext' | 'partial' | 'fallback' | 'disabled'
  error?: MosaicError
}

type NarrativeResponse = {
  narrative?: NarrativeAnalysis
  enrichmentMode?: 'fulltext' | 'partial' | 'fallback' | 'disabled'
  error?: MosaicError
}

export function ArticleClient({ topicId }: { topicId: string }) {
  const router = useRouter()
  const [topic, setTopic] = useState<TopicMeta | null>(null)
  const [comparison, setComparison] = useState<ComparisonAnalysis | null>(null)
  const [narrative, setNarrative] = useState<NarrativeAnalysis | null>(null)
  const [metaError, setMetaError] = useState<MosaicError | null>(null)
  const [comparisonError, setComparisonError] = useState<MosaicError | null>(null)
  const [narrativeError, setNarrativeError] = useState<MosaicError | null>(null)
  const [enrichmentNotice, setEnrichmentNotice] = useState<string | null>(null)

  useEffect(() => {
    if (metaError) {
      router.push(`/error?code=${encodeURIComponent(metaError.code)}&message=${encodeURIComponent(metaError.message)}`)
    }
  }, [metaError, router])

  useEffect(() => {
    if (!enrichmentNotice) return
    const timeout = setTimeout(() => setEnrichmentNotice(null), 6_000)
    return () => clearTimeout(timeout)
  }, [enrichmentNotice])

  useEffect(() => {
    const controller = new AbortController()

    async function requestJson<T>(url: string): Promise<{ response: Response; payload: T }> {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' })
      const contentType = response.headers.get('content-type') ?? ''
      if (!contentType.includes('application/json')) {
        throw new Error(`HTTP_${response.status}: Server returned non-JSON response (${response.statusText || 'Error'})`)
      }
      return { response, payload: (await response.json()) as T }
    }

    async function load() {
      setEnrichmentNotice(null)
      try {
        const { response, payload } = await requestJson<TopicResponse>(getApiUrl(`/api/topics/${encodeURIComponent(topicId)}`))
        if (!response.ok || payload.error || !payload.topic) {
          setMetaError(payload.error ?? { code: `HTTP_${response.status}`, message: response.statusText })
          return
        }
        setTopic(payload.topic)
      } catch (error) {
        if (!controller.signal.aborted) {
          setMetaError({ code: 'TOPIC_META_REQUEST_FAILED', message: error instanceof Error ? error.message : 'Could not request topic metadata.' })
        }
        return
      }

      // Fetch comparison and narrative in parallel
      const fetchComparison = async () => {
        try {
          const { response, payload } = await requestJson<ComparisonResponse>(getApiUrl(`/api/topics/${encodeURIComponent(topicId)}/comparison`))
          if (!response.ok || payload.error || !payload.comparison) {
            setComparisonError(payload.error ?? { code: `HTTP_${response.status}`, message: response.statusText })
          } else {
            setComparison(payload.comparison)
            if (payload.enrichmentMode === 'fallback') {
              setEnrichmentNotice('FreeNewsAPI enrichment failed. Using available article summaries instead.')
            } else if (payload.enrichmentMode === 'partial') {
              setEnrichmentNotice('Some articles could not be enriched. Continuing with available full text and summaries.')
            }
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setComparisonError({ code: 'COMPARISON_REQUEST_FAILED', message: error instanceof Error ? error.message : 'Could not request comparison analysis.' })
          }
        }
      }

      const fetchNarrative = async () => {
        try {
          const { response, payload } = await requestJson<NarrativeResponse>(getApiUrl(`/api/topics/${encodeURIComponent(topicId)}/narrative`))
          if (!response.ok || payload.error || !payload.narrative) {
            setNarrativeError(payload.error ?? { code: `HTTP_${response.status}`, message: response.statusText })
          } else {
            setNarrative(payload.narrative)
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setNarrativeError({ code: 'NARRATIVE_REQUEST_FAILED', message: error instanceof Error ? error.message : 'Could not request narrative analysis.' })
          }
        }
      }

      await Promise.allSettled([fetchComparison(), fetchNarrative()])
    }

    load()
    return () => controller.abort()
  }, [topicId])

  if (metaError) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">
        <BackLink />
        <ErrorPanel error={metaError} />
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">
      <BackLink />
      {enrichmentNotice ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-5 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm text-amber-950 shadow-lg dark:border-amber-400/40 dark:bg-amber-950 dark:text-amber-100"
        >
          {enrichmentNotice}
        </div>
      ) : null}
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.72fr)] lg:gap-20">
        <article>
          {topic ? <SourceChips sources={topic.sources} /> : null}
          {topic ? (
            <>
              {topic.published_at ? (
                <p className="mt-7 text-xs font-semibold uppercase tracking-[0.17em] text-accent">
                  {formatDate(topic.published_at)}
                </p>
              ) : null}
              <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-[-0.04em] md:text-6xl">{topic.neutral_headline}</h1>
            </>
          ) : (
            <div className="py-8">
              <Loader title="Opening this story…" subtitle="Gathering the reports behind it" size="md" />
            </div>
          )}
          <div className="mt-6 flex items-center gap-2 border-y border-border py-3 text-xs text-muted-foreground">
            <Info size={15} className="text-accent" />
            <span>
              <strong className="font-medium text-foreground">Synthesized overview.</strong> This is not a single published article.
            </span>
          </div>
          <div className="mt-9 space-y-9 text-[15px] leading-7 text-muted-foreground">
            {narrativeError ? (
              narrativeError.code === 'INSUFFICIENT_TOPIC_SOURCES' ? (
                <div className="rounded-xl border border-border bg-card p-8 text-center">
                  <p className="font-serif text-2xl text-foreground">Multi-source comparison unavailable</p>
                  <p className="mt-3 text-sm text-muted-foreground">
                    This story currently has only one reporting outlet. Mosaic synthesizes comparisons exclusively when two or more independent sources report on a topic.
                  </p>
                  {topic?.sources[0] ? (
                    <div className="mt-6">
                      <a
                        href={topic.sources[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                      >
                        Read coverage on {topic.sources[0].name} <ExternalLink size={13} />
                      </a>
                    </div>
                  ) : null}
                </div>
              ) : (
                <ErrorPanel error={narrativeError} />
              )
            ) : null}
            {!narrative && !narrativeError ? (
              <div className="py-12">
                <Loader title="Initializing AI analysis..." subtitle="Synthesizing claims and extracting key perspectives" size="lg" />
              </div>
            ) : null}
            {narrative ? (
              <>
                <p>{narrative.opening_paragraph}</p>
                {narrative.sections.map((section) => (
                  <section key={section.label}>
                    <SectionHeading>{section.label}</SectionHeading>
                    <p>{section.body}</p>
                  </section>
                ))}
                <section className="border-t border-border pt-8">
                  <SectionHeading>Conclusion</SectionHeading>
                  <p>{narrative.conclusion}</p>
                </section>
              </>
            ) : null}
          </div>
        </article>
        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start" id="sources">
          <CoverageCard narrative={narrative} topic={topic} />
          <SourcesCard topic={topic} comparison={comparison} error={comparisonError} />
          <DiffersCard narrative={narrative} error={narrativeError} topic={topic} />
        </aside>
      </div>
    </main>
  )
}

function BackLink() {
  return (
    <Link href="/news" className="mb-10 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-accent">
      <ArrowLeft size={15} /> Back to news
    </Link>
  )
}

function SourceChips({ sources }: { sources: TopicMeta['sources'] }) {
  return (
    <div className="flex items-center gap-1.5" aria-label="Sources">
      {sources.slice(0, 6).map((source, index) => (
        <a
          key={`${source.url}-${index}`}
          href={source.url}
          title={source.name}
          className="flex size-7 items-center justify-center rounded-full border border-border bg-card text-[10px] font-semibold tracking-wide text-muted-foreground transition-colors hover:border-accent hover:text-accent"
        >
          {initials(source.name)}
          <span className="sr-only">Source {index + 1}</span>
        </a>
      ))}
    </div>
  )
}

function CoverageCard({ narrative, topic }: { narrative: NarrativeAnalysis | null; topic: TopicMeta | null }) {
  if (topic && topic.sources.length < 2) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <Percent size={15} className="text-accent" /> Source overlap
        </div>
        <p className="mt-4 font-serif text-4xl leading-none tracking-[-0.05em] text-muted-foreground">N/A</p>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">Requires multiple independent sources to calculate overlap metrics.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        <Percent size={15} className="text-accent" /> Source overlap
      </div>
      {narrative ? (
        <>
          <div className="mt-4 flex items-end gap-3">
            <CountUp
              from={0}
              to={Math.round(narrative.coverage_overlap_percent)}
              separator=","
              direction="up"
              duration={1}
              className="font-serif text-6xl leading-none tracking-[-0.05em]"
              delay={0}
            />
            <span className="pb-1 font-serif text-3xl text-accent">%</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">of analyzed claims are corroborated across multiple reporting sources.</p>
        </>
      ) : (
        <div className="py-6">
          <Loader title="Calculating metrics..." subtitle="Processing claim overlap percentage" size="sm" />
        </div>
      )}
    </div>
  )
}

function SourcesCard({ topic, comparison, error }: { topic: TopicMeta | null; comparison: ComparisonAnalysis | null; error: MosaicError | null }) {
  const isInsufficient = error?.code === 'INSUFFICIENT_TOPIC_SOURCES'

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        <Layers3 size={15} className="text-accent" /> Sources reviewed
      </div>
      {error && !isInsufficient ? <ErrorPanel error={error} /> : null}
      {!topic || (!comparison && !error) ? (
        <div className="py-6">
          <Loader title="Reading the coverage…" subtitle="Looking at each source" size="sm" />
        </div>
      ) : null}
      {topic && (comparison || isInsufficient) ? (
        <div className="space-y-5">
          {topic.sources.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="group flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">{source.name}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {comparison ? sourceFraming(source.name, comparison) : source.framing}
                </p>
              </div>
              <ExternalLink size={14} className="mt-0.5 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" />
            </a>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function DiffersCard({ narrative, error, topic }: { narrative: NarrativeAnalysis | null; error: MosaicError | null; topic: TopicMeta | null }) {
  const isInsufficient = error?.code === 'INSUFFICIENT_TOPIC_SOURCES' || (topic && topic.sources.length < 2)

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 dark:border-amber-400/30 dark:bg-amber-950/25">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-200">
        <GitBranch size={15} /> Differs on
      </div>
      {error && !isInsufficient ? <p className="mt-3 text-sm leading-6 text-amber-950/70 dark:text-amber-100/80">{error.code}: {error.message}</p> : null}
      {isInsufficient ? (
        <p className="mt-3 text-sm leading-6 text-amber-950/70 dark:text-amber-100/80">Single source coverage — divergence analysis requires multiple independent reporting sources.</p>
      ) : null}
      {!narrative && !error && !isInsufficient ? (
        <div className="py-6">
          <Loader title="Comparing the coverage…" subtitle="Finding where reports differ" size="sm" />
        </div>
      ) : null}
      {narrative && !isInsufficient ? <p className="mt-3 text-sm leading-6 text-amber-950/70 dark:text-amber-100/80">{narrative.differs_on}</p> : null}
      <div className="mt-4 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
        <AlertTriangle size={14} /> Difference, not a verdict
      </div>
    </div>
  )
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.17em] text-foreground">
      <GitBranch size={15} className="text-accent" />
      {children}
    </h2>
  )
}

function initials(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return letters || name.slice(0, 2).toUpperCase()
}

function sourceFraming(source: string, comparison: ComparisonAnalysis) {
  const conflict = comparison.claims.flatMap((claim) => claim.conflicting).find((item) => item.source === source)
  return conflict ? `${conflict.stance} ${conflict.emphasis}` : comparison.overall_note
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(value))
}
