import { useEffect, useRef, useState } from 'react'
import { CameraOff, Flashlight, Loader2 } from 'lucide-react'
import { decodeSource } from '../lib/qr/decoder'

function describeCameraError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Camera permission was denied. Allow camera access in your browser settings, then try again.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.'
  if (name === 'NotReadableError') return 'The camera is in use by another app. Close it and try again.'
  return 'The camera could not be started.'
}

const CORNERS = [
  'left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl',
  'right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl',
  'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl',
  'bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl',
]

export default function CameraScanner({ onDetected }: { onDetected: (raw: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const onDetectedRef = useRef(onDetected)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [hasTorch, setHasTorch] = useState(false)
  const [torchOn, setTorchOn] = useState(false)

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  useEffect(() => {
    let cancelled = false
    let stream: MediaStream | null = null
    let timer: number | undefined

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
        const video = videoRef.current
        if (cancelled || !video) return stop()
        video.srcObject = stream
        await video.play()
        setReady(true)

        const track = stream.getVideoTracks()[0]
        trackRef.current = track
        const caps = track.getCapabilities?.() as { torch?: boolean } | undefined
        setHasTorch(Boolean(caps?.torch))

        const tick = async () => {
          if (cancelled) return
          if (video.readyState >= 2) {
            try {
              const values = await decodeSource(video)
              if (values.length === 1 && !cancelled) {
                cancelled = true
                stop()
                onDetectedRef.current(values[0])
                return
              }
            } catch {
              /* ignore a failed frame and keep scanning */
            }
          }
          if (!cancelled) timer = window.setTimeout(tick, 250)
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

  async function toggleTorch() {
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ torch: !torchOn } as MediaTrackConstraintSet] })
      setTorchOn(!torchOn)
    } catch {
      setHasTorch(false)
    }
  }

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
            setTorchOn(false)
            setAttempt((a) => a + 1)
          }}
          className="mt-4 rounded-full border border-slate-600 bg-slate-900 px-4 py-2 text-sm"
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-black">
      <video ref={videoRef} playsInline muted className="h-[65vh] w-full object-cover" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
        {CORNERS.map((c) => (
          <span key={c} className={`absolute h-10 w-10 border-white ${c}`} />
        ))}
      </div>
      {hasTorch && (
        <button type="button" onClick={toggleTorch} aria-pressed={torchOn} aria-label="Torch"
          className={`absolute right-3 top-3 rounded-full p-3 ${torchOn ? 'bg-white text-black' : 'bg-black/60 text-white'}`}>
          <Flashlight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      <div role="status" className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/70 py-3 text-sm text-white">
        {ready ? 'Hold the QR code inside the frame' : (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Starting camera…</>)}
      </div>
    </div>
  )
}