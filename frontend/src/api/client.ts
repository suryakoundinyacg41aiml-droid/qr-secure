import { API_BASE } from '../lib/config'
import { getDeviceId, getSaveHistoryPref } from '../lib/device'
import type { AnalysisReport, HistoryDetail, HistoryItem } from './types'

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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'X-Device-Id': getDeviceId() },
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError('Could not reach the server. Check your connection and try again.')
  }

  if (!res.ok) {
    let message = 'The server returned an error.'
    if (res.status === 422) {
      const body = (await res.json().catch(() => null)) as { detail?: unknown } | null
      message = typeof body?.detail === 'string' ? body.detail : 'This link could not be analysed.'
    } else if (res.status === 429) {
      message = 'Too many requests. Please wait a minute and try again.'
    }
    throw new ApiError(message, res.status)
  }
  return (await res.json()) as T
}

export function analyzeUrl(
  url: string,
  source: 'camera' | 'upload',
  signal?: AbortSignal,
): Promise<AnalysisReport> {
  return request<AnalysisReport>('/api/v1/analyze', {
    method: 'POST',
    body: JSON.stringify({ url, source, save_history: getSaveHistoryPref() }),
    signal,
  })
}

export const listHistory = (signal?: AbortSignal) =>
  request<HistoryItem[]>('/api/v1/history', { signal })

export const getHistoryDetail = (scanId: string) =>
  request<HistoryDetail>(`/api/v1/history/${scanId}`)

export const clearHistory = () =>
  request<{ deleted: number }>('/api/v1/history', { method: 'DELETE' })