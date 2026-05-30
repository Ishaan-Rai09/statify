"use client"

import { useEffect, useRef, useState } from "react"

export function useCountUp(value: number, duration = 800) {
  const [displayValue, setDisplayValue] = useState(0)
  const startTimeRef = useRef<number | null>(null)
  const startValueRef = useRef(0)

  useEffect(() => {
    if (!Number.isFinite(value)) {
      setDisplayValue(0)
      return
    }

    startTimeRef.current = null
    startValueRef.current = displayValue

    const step = (timestamp: number) => {
      if (startTimeRef.current === null) {
        startTimeRef.current = timestamp
      }

      const elapsed = timestamp - startTimeRef.current
      const progress = Math.min(elapsed / duration, 1)
      const nextValue = startValueRef.current + (value - startValueRef.current) * progress

      setDisplayValue(nextValue)

      if (progress < 1) {
        requestAnimationFrame(step)
      }
    }

    const rafId = requestAnimationFrame(step)

    return () => cancelAnimationFrame(rafId)
  }, [value, duration])

  return displayValue
}
