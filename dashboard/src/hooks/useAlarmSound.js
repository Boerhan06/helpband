import { useEffect } from 'react'

const EVERY_MS = 3000 // dua nada tiap 3 detik

// Bunyi peringatan Web Audio selama `active` dan suara dinyalakan.
// Browser baru mengizinkan suara setelah pengguna berinteraksi (klik/tombol). Karena itu
// AudioContext baru dibuat setelah ada interaksi; sebelum itu hook menunggu interaksi pertama
// (supaya tidak muncul peringatan "AudioContext was not allowed to start").
export function useAlarmSound(active, enabled) {
  useEffect(() => {
    if (!active || !enabled) return
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    let ctx = null
    let timer = null

    const beep = () => {
      if (ctx?.state !== 'running') return
      const t = ctx.currentTime
      for (const [offset, freq] of [
        [0, 880],
        [0.22, 660],
      ]) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.0001, t + offset)
        gain.gain.exponentialRampToValueAtTime(0.2, t + offset + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.18)
        osc.connect(gain).connect(ctx.destination)
        osc.start(t + offset)
        osc.stop(t + offset + 0.2)
      }
    }

    const start = () => {
      if (!ctx) {
        try {
          ctx = new Ctx()
        } catch {
          return
        }
        timer = setInterval(beep, EVERY_MS)
      }
      if (ctx.state === 'suspended') ctx.resume().then(beep).catch(() => {})
      else beep()
    }

    // Sudah pernah berinteraksi (mis. baru saja klik Masuk) → langsung bunyi.
    if (navigator.userActivation?.hasBeenActive) start()
    const onGesture = () => {
      if (!ctx || ctx.state === 'suspended') start()
    }
    window.addEventListener('pointerdown', onGesture)
    window.addEventListener('keydown', onGesture)

    return () => {
      clearInterval(timer)
      window.removeEventListener('pointerdown', onGesture)
      window.removeEventListener('keydown', onGesture)
      ctx?.close().catch(() => {})
    }
  }, [active, enabled])
}
