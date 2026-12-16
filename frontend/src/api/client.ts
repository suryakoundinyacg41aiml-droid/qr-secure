import { API_BASE } from '../lib/config'
import type { AnalysisReport } from './types'

export interface HealthResponse {
  status: string
  service: string
  version: string
}

export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/health`, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as HealthResponse
}

export async function analyzeUrl(
  url: string,
  source: 'camera' | 'upload',
  signal?: AbortSignal,
): Promise<AnalysisReport> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, source }),
      signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError('Could not reach the analysis server. Check your connection and try again.')
  }

  if (!res.ok) {
    let message = 'The analysis server returned an error.'
    if (res.status === 422) {
      const body = (await res.json().catch(() => null)) as { detail?: unknown } | null
      message = typeof body?.detail === 'string' ? body.detail : 'This link could not be analysed.'
    } else if (res.status === 429) {
      message = 'Too many requests. Please wait a minute and try again.'
    }
    throw new ApiError(message, res.status)
  }
  return (await res.json()) as AnalysisReport
}