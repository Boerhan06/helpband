import { useData } from '../context/useData'
import { BPM_HIGH, BPM_LOW, isBpmOut } from '../utils/format'

// Batas BPM normal dari Pengaturan > Sistem (bawaan 50–110).
export function useBpmLimits() {
  const { settings } = useData()
  const lo = settings.bpmLow ?? BPM_LOW
  const hi = settings.bpmHigh ?? BPM_HIGH
  return { lo, hi, isOut: (bpm) => isBpmOut(bpm, lo, hi) }
}
