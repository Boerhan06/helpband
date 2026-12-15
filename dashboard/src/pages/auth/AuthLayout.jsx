import { Watch } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'
import { afterLogin, useAuth } from '../../context/useAuth'

// Tata letak halaman autentikasi: form di kiri, pratinjau dashboard di kanan
// (layar kecil: hanya form). Pengguna yang sudah masuk diarahkan ke berandanya.
export default function AuthLayout({ children }) {
  const { user } = useAuth()
  const from = useLocation().state?.from
  if (user) return <Navigate to={afterLogin(user.role, from)} replace />

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-8">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Watch size={17} />
            </span>
            Smart SOS
          </span>
          <ThemeToggle />
        </div>
        <main className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">{children}</div>
        </main>
      </div>

      <div className="relative hidden overflow-hidden bg-muted lg:block" aria-hidden="true">
        <div className="absolute top-14 left-14 max-w-md">
          <p className="text-2xl font-semibold tracking-tight">
            Respons SOS dalam hitungan detik.
          </p>
          <p className="mt-2 text-muted-foreground">
            Pantau BPM, baterai, dan status SOS dalam satu layar.
          </p>
        </div>
        <img
          src="/auth-preview-light.webp"
          alt=""
          className="absolute top-52 left-14 w-[1000px] max-w-none rounded-xl border shadow-2xl dark:hidden"
        />
        <img
          src="/auth-preview-dark.webp"
          alt=""
          className="absolute top-52 left-14 hidden w-[1000px] max-w-none rounded-xl border shadow-2xl dark:block"
        />
      </div>
    </div>
  )
}

export function AuthHeading({ title, children }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children && <p className="mt-1.5 text-sm text-muted-foreground">{children}</p>}
    </div>
  )
}
