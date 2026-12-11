export type LiveStats = {
  stories: number
  outlets: number
  articles: number
  claims: number
  providers: number
  generatedAt: string
}

export function getApiBaseUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_MOSAIC_API_URL?.trim()
  if (!apiUrl) {
    throw new Error('NEXT_PUBLIC_MOSAIC_API_URL must be configured.')
  }
  return apiUrl.replace(/\/$/, '')
}

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${getApiBaseUrl()}${cleanPath}`
}

export async function fetchLiveStats(signal?: AbortSignal): Promise<LiveStats> {
  const response = await fetch(getApiUrl('/api/stats'), { cache: 'no-store', signal })
  if (!response.ok) {
    throw new Error(`Live stats request failed with status ${response.status}.`)
  }

  const data: unknown = await response.json()
  if (!isLiveStats(data)) {
    throw new Error('Live stats response has an invalid shape.')
  }
  return data
}

function isLiveStats(value: unknown): value is LiveStats {
  if (!value || typeof value !== 'object') return false
  const stats = value as Record<string, unknown>
  const countKeys = ['stories', 'outlets', 'articles', 'claims', 'providers'] as const
  return countKeys.every((key) => Number.isSafeInteger(stats[key]) && Number(stats[key]) >= 0) &&
    typeof stats.generatedAt === 'string' &&
    Number.isFinite(Date.parse(stats.generatedAt))
}
