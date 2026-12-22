import { useState, useEffect, useCallback, useRef } from 'react'

interface UseExamTimerOptions {
  initialSeconds: number
  isLoaded: boolean
  onTimeUp: () => void
}

export function useExamTimer({ initialSeconds, isLoaded, onTimeUp }: UseExamTimerOptions) {
  const [remainingSeconds, setRemainingSeconds] = useState(initialSeconds)
  const hasStartedRef = useRef(false)
  const onTimeUpRef = useRef(onTimeUp)
  useEffect(() => {
    onTimeUpRef.current = onTimeUp
  }, [onTimeUp])

  useEffect(() => {
    if (isLoaded) {
      hasStartedRef.current = true
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRemainingSeconds(initialSeconds)
      if (initialSeconds <= 0) {
        onTimeUpRef.current()
      }
    }
  }, [initialSeconds, isLoaded])

  useEffect(() => {
    if (!hasStartedRef.current) return

    if (remainingSeconds <= 0) {
      onTimeUpRef.current()
      return
    }

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [remainingSeconds])

  const formatTime = useCallback((seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }, [])

  const isWarning = remainingSeconds <= 300 && remainingSeconds > 60
  const isCritical = remainingSeconds <= 60

  return {
    remainingSeconds,
    formattedTime: formatTime(remainingSeconds),
    isWarning,
    isCritical,
  }
}
