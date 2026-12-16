import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { AnalysisReport } from '../api/types'
import type { QrContent } from '../lib/qr/classify'

export type ScanSource = 'camera' | 'upload'

interface ScanContextValue {
  content: QrContent | null
  source: ScanSource
  report: AnalysisReport | null
  startScan: (content: QrContent, source: ScanSource) => void
  setReport: (report: AnalysisReport | null) => void
  reset: () => void
}

const ScanContext = createContext<ScanContextValue | null>(null)

export function ScanProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<QrContent | null>(null)
  const [source, setSource] = useState<ScanSource>('camera')
  const [report, setReport] = useState<AnalysisReport | null>(null)

  const startScan = useCallback((c: QrContent, s: ScanSource) => {
    setContent(c)
    setSource(s)
    setReport(null)
  }, [])

  const reset = useCallback(() => {
    setContent(null)
    setReport(null)
  }, [])

  const value = useMemo(
    () => ({ content, source, report, startScan, setReport, reset }),
    [content, source, report, startScan, reset],
  )
  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useScan(): ScanContextValue {
  const ctx = useContext(ScanContext)
  if (!ctx) throw new Error('useScan must be used inside ScanProvider')
  return ctx
}