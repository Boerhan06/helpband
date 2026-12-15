import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { FormField, PasswordInput, TextInput } from '../components/FormField'
import { afterLogin, useAuth } from '../context/useAuth'
import { DEMO_ACCOUNTS } from '../services/auth'
import AuthLayout, { AuthHeading } from './auth/AuthLayout'

// Halaman masuk. Admin lanjut ke /verifikasi (OTP); penanggap langsung ke dashboard.
export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from || null
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState(null)

  function submit(e) {
    e.preventDefault()
    if (!login.trim() || !password) {
      setError('Isi username/email dan password.')
      return
    }
    const result = signIn(login, password, remember, from)
    if (result.error) {
      setError(result.error)
      return
    }
    if (result.otp) {
      navigate('/verifikasi')
      return
    }
    toast.success(`Selamat datang, ${result.user.name}`)
    navigate(afterLogin(result.user.role, from), { replace: true })
  }

  function fillDemo(account) {
    setLogin(account.username)
    setPassword(account.password)
    setError(null)
  }

  return (
    <AuthLayout>
      <AuthHeading title="Masuk">Masuk ke dashboard pemantauan.</AuthHeading>

      <form onSubmit={submit} className="grid gap-4" noValidate>
        <FormField id="login" label="Username atau email">
          <TextInput
            id="login"
            autoComplete="username"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoFocus
          />
        </FormField>
        <FormField
          id="password"
          label="Password"
          extra={
            <Link to="/lupa-password" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Lupa password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <div className="flex items-center gap-2">
          <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          <Label htmlFor="remember" className="font-normal">
            Ingat saya
          </Label>
        </div>
        {error && (
          <p role="alert" className="rounded-md bg-crit-soft px-3 py-2 text-sm text-crit">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full">
          Masuk
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" />
        atau
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        variant="outline"
        className="w-full"
        onClick={() => toast.info('Masuk dengan Google belum tersedia di mode demo.')}
      >
        <GoogleMark />
        Masuk Google
      </Button>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Belum punya akun?{' '}
        <Link to="/daftar" className="font-medium text-foreground underline-offset-4 hover:underline">
          Daftar
        </Link>
      </p>

      <DemoAccounts onPick={fillDemo} />
    </AuthLayout>
  )
}

function DemoAccounts({ onPick }) {
  return (
    <details className="mt-5 rounded-lg border border-dashed p-3 text-sm">
      <summary className="cursor-pointer font-medium">Akun Demo</summary>
      <ul className="mt-2 grid gap-1">
        {DEMO_ACCOUNTS.map((a) => (
          <li key={a.username}>
            <button
              type="button"
              onClick={() => onPick(a)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="font-mono text-xs">{a.username}</span>
              <span className="font-mono text-xs text-muted-foreground">{a.password}</span>
              <span className="ml-auto text-xs text-muted-foreground">{a.role}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

// Logo "G" untuk tombol masuk dengan Google.
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3Z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  )
}
