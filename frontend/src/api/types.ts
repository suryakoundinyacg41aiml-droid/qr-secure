export type CheckStatus = 'pass' | 'warn' | 'fail' | 'unavailable'
export type Classification = 'low_risk' | 'suspicious' | 'malicious'

export interface CheckResult {
  id: string
  title: string
  status: CheckStatus
  points: number
  detail: string
}

export interface IntelFinding {
  source: string
  category: string
  detail: string
}

export interface UrlInfo {
  original: string
  normalised: string
  scheme: string
  host: string
  registered_domain: string
  port: number | null
  path: string
  is_https: boolean
}

export interface AnalysisReport {
  scan_id: string
  classification: Classification
  score: number
  summary: string
  recommendation: string
  allow_proceed: boolean
  url: UrlInfo
  checks: CheckResult[]
  intel: IntelFinding[]
  disclaimer: string
  analysed_at: string
  duration_ms: number
}
export interface HistoryItem {
  scan_id: string
  created_at: string
  url: string
  domain: string
  classification: Classification
  score: number
  reason: string
}

export interface HistoryDetail extends HistoryItem {
  checks: CheckResult[]
}