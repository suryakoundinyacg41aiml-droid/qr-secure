import { useEffect, useRef, useState } from 'react'
import { CameraOff, Loader2 } from 'lucide-react'
import { decodeSource } from '../lib/qr/decoder'

function describeCameraError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Camera permission was denied. Allow camera access in your browser settings, then try again.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return 'No camera was found on this device.'
  if (name === 'NotReadableError') return 'The camera is in use by another app. Close it and try again.'
  return 'The camera could not be started.'
}

export default function CameraScanner({ onDetected }: { onDetected: (raw: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onDetectedRef = useRef(onDetected)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  useEffect(() => {
    let cancelled = false
    let stream: MediaStream | null = null
    let timer: number | undefined
    let busy = false

    const stop = () => {
      window.clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }

    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError('Camera access needs a secure (HTTPS) connection and a supported browser.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          stop()
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        setReady(true)

        const tick = async () => {
          if (cancelled) return
          if (!busy && video.readyState >= 2) {
            busy = true
            try {
              const values = await decodeSource(video)
              if (values.length > 0 && !cancelled) {
                cancelled = true
                stop()
                onDetectedRef.current(values[0])
                return
              }
            } catch {
              /* ignore a failed frame and keep scanning */
            } finally {
              busy = false
            }
          }
          timer = window.setTimeout(tick, 250)
        }
        void tick()
      } catch (e) {
        if (!cancelled) setError(describeCameraError(e))
      }
    }

    void start()
    return () => {
      cancelled = true
      stop()
    }
  }, [attempt])

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-center">
        <CameraOff className="mx-auto h-8 w-8 text-red-400" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-200">{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null)
            setReady(false)
            setAttempt((a) => a + 1)
          }}
          className="mt-4 rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800"
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-black">
      <video ref={videoRef} playsInline muted className="aspect-[3/4] w-full object-cover sm:aspect-video" />
      <div className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-emerald-400/70" aria-hidden="true" />
      <div role="status" className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-slate-950/80 py-2 text-sm text-slate-200">
        {ready ? 'Point the camera at a QR code' : (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Starting camera…</>)}
      </div>
    </div>
  )
}