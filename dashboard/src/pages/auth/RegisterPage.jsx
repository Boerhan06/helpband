import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { FormField, PasswordInput, TextInput } from '../../components/FormField'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'
import { PASSWORD_MIN, validateRegistration } from '../../services/auth'
import AuthLayout, { AuthHeading } from './AuthLayout'

const EMPTY = { name: '', email: '', password: '', confirm: '' }

// Pendaftaran penanggap. Akun baru menunggu persetujuan admin sebelum bisa masuk.
export default function RegisterPage() {
  const { register } = useAuth()
  const { users } = useData()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(null)

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }

  function submit(e) {
    e.preventDefault()
    const found = validateRegistration(users, form)
    setErrors(found)
    if (Object.keys(found).length) {
      document.getElementById(Object.keys(found)[0])?.focus()
      return
    }
    register(form)
    setDone(form.email.trim())
  }

  if (done) {
    return (
      <AuthLayout>
        <div role="status" className="text-center">
          <CircleCheck size={40} className="mx-auto text-ok" />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Pendaftaran terkirim</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Akun <strong className="text-foreground">{done}</strong> sedang menunggu persetujuan admin.
            Setelah disetujui, kamu bisa masuk memakai email dan password tadi.
          </p>
          <Button asChild className="mt-6 w-full">
            <Link to="/masuk">Ke halaman masuk</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <AuthHeading title="Buat akun">
        Daftar sebagai penanggap. Admin perlu menyetujui akunmu sebelum bisa dipakai.
      </AuthHeading>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <FormField id="name" label="Nama lengkap" error={errors.name}>
          <TextInput id="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        </FormField>
        <FormField id="email" label="Email" error={errors.email}>
          <TextInput id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        </FormField>
        <FormField id="password" label="Password" error={errors.password}>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder={`Minimal ${PASSWORD_MIN} karakter`}
            value={form.password}
            onChange={set('password')}
            error={errors.password}
          />
        </FormField>
        <FormField id="confirm" label="Konfirmasi password" error={errors.confirm}>
          <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        </FormField>
        <Button type="submit" className="w-full">
          Daftar
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Sudah punya akun?{' '}
        <Link to="/masuk" className="font-medium text-foreground underline-offset-4 hover:underline">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  )
}
