import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp'
import { afterLogin, useAuth } from '../../context/useAuth'
import { useNow } from '../../hooks/useNow'
import { DEMO_OTP, OTP_RESEND_SECONDS } from '../../services/auth'
import AuthLayout, { AuthHeading } from './AuthLayout'

// Verifikasi dua langkah untuk admin: kode 6 digit dalam 3 grup.
export default function OtpPage() {
  const { otp, verifyOtp, resendOtp, cancelOtp } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState(null)
  const now = useNow()

  if (!otp) return <Navigate to="/masuk" replace />
  const wait = Math.max(0, OTP_RESEND_SECONDS - Math.floor((now - otp.sentAt) / 1000))

  function submit(e) {
    e?.preventDefault()
    const result = verifyOtp(code)
    if (result.error) {
      setError(result.error)
      setCode('')
      return
    }
    toast.success('Verifikasi berhasil')
    navigate(afterLogin('admin', result.from), { replace: true })
  }

  function resend() {
    resendOtp()
    setError(null)
    toast.info(`Kode baru dikirim ke ${otp.email}. Kode demo: ${DEMO_OTP}`)
  }

  return (
    <AuthLayout>
      <AuthHeading title="Verifikasi dua langkah">
        Masukkan kode 6 digit yang dikirim ke <strong className="text-foreground">{otp.email}</strong>.
        Kode demo: <span className="font-mono">{DEMO_OTP}</span>.
      </AuthHeading>

      <form onSubmit={submit} className="grid gap-4">
        <InputOTP
          maxLength={6}
          value={code}
          onChange={(v) => {
            setCode(v.replace(/\D/g, ''))
            setError(null)
          }}
          pattern="^[0-9]*$"
          inputMode="numeric"
          autoFocus
          aria-label="Kode verifikasi 6 digit"
          containerClassName="justify-between"
        >
          {[0, 2, 4].map((start, i) => (
            <Group key={start} start={start} separator={i > 0} />
          ))}
        </InputOTP>
        {error && (
          <p role="alert" className="rounded-md bg-crit-soft px-3 py-2 text-sm text-crit">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={code.length < 6}>
          Verifikasi
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Belum menerima kode?{' '}
        {wait > 0 ? (
          <span className="tabular-nums">Kirim ulang dalam {wait} detik</span>
        ) : (
          <button type="button" onClick={resend} className="cursor-pointer font-medium text-foreground underline-offset-4 hover:underline">
            Kirim ulang kode
          </button>
        )}
      </p>
      <p className="mt-2 text-center text-sm">
        <Link to="/masuk" onClick={cancelOtp} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    </AuthLayout>
  )
}

function Group({ start, separator }) {
  return (
    <>
      {separator && <InputOTPSeparator />}
      <InputOTPGroup>
        <InputOTPSlot index={start} className="size-11 text-lg" />
        <InputOTPSlot index={start + 1} className="size-11 text-lg" />
      </InputOTPGroup>
    </>
  )
}
