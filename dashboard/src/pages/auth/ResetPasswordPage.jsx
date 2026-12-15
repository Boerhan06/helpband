import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FormField, PasswordInput } from '../../components/FormField'
import { useAuth } from '../../context/useAuth'
import { PASSWORD_MIN, validatePassword } from '../../services/auth'
import AuthLayout, { AuthHeading } from './AuthLayout'

// Membuat password baru dari tautan reset (simulasi: email ada di parameter tautan).
export default function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  const email = useSearchParams()[0].get('email') || ''
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined, link: undefined }))
  }

  function submit(e) {
    e.preventDefault()
    const found = validatePassword(form)
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    const result = resetPassword(email, form.password)
    if (result.error) {
      setErrors({ link: result.error })
      return
    }
    toast.success('Password diperbarui. Silakan masuk dengan password baru.')
    navigate('/masuk', { replace: true })
  }

  return (
    <AuthLayout>
      <AuthHeading title="Buat password baru">
        {email ? (
          <>
            Untuk akun <strong className="text-foreground">{email}</strong>.
          </>
        ) : (
          'Tautan reset tidak lengkap.'
        )}
      </AuthHeading>
      {!email ? (
        <Button asChild className="w-full">
          <Link to="/lupa-password">Minta tautan baru</Link>
        </Button>
      ) : (
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <FormField id="password" label="Password baru" error={errors.password}>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              placeholder={`Minimal ${PASSWORD_MIN} karakter`}
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              autoFocus
            />
          </FormField>
          <FormField id="confirm" label="Konfirmasi password baru" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          </FormField>
          {errors.link && (
            <p role="alert" className="rounded-md bg-crit-soft px-3 py-2 text-sm text-crit">
              {errors.link}{' '}
              <Link to="/lupa-password" className="font-medium underline underline-offset-4">
                Minta tautan baru
              </Link>
            </p>
          )}
          <Button type="submit" className="w-full">
            Simpan password
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/masuk" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    </AuthLayout>
  )
}
