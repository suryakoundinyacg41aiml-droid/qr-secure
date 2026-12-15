import { useEffect, useState } from 'react'
import { getHealth } from '../api/client'

export type BackendStatus = 'checking' | 'online' | 'offline'

// 30 s timeout: free hosting tiers can take a while to wake up.
const TIMEOUT_MS = 30000

export function useBackendStatus(): BackendStatus {
  const [status, setStatus] = useState<BackendStatus>('checking')

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    getHealth(controller.signal)
      .then(() => active && setStatus('online'))
      .catch(() => active && setStatus('offline'))
      .finally(() => clearTimeout(timer))

    return () => {
      active = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  return status
}