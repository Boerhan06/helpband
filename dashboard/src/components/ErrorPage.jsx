import { Link, useInRouterContext } from 'react-router-dom'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'

const PAGES = {
  401: {
    title: 'Belum masuk',
    text: 'Silakan masuk dulu untuk membuka halaman ini.',
  },
  403: {
    title: 'Akses ditolak',
    text: 'Halaman ini khusus admin. Akunmu tidak punya izin untuk membukanya.',
  },
  404: {
    title: 'Halaman tidak ditemukan',
    text: 'Halaman yang kamu cari tidak ada atau sudah dipindahkan.',
  },
  500: {
    title: 'Terjadi kesalahan',
    text: 'Ada masalah di aplikasi. Coba muat ulang halaman.',
  },
  503: {
    title: 'Sedang pemeliharaan',
    text: 'Dashboard sedang dalam pemeliharaan dan akan segera kembali.',
  },
}

// Halaman galat: angka besar, judul, keterangan, tombol Kembali & Ke Beranda.
// embedded = tampil di dalam area konten layout (sidebar tetap ada).
// onLogin (401) mengganti "Ke Beranda" dengan "Masuk"; onLogout (503) mengganti "Kembali" dengan "Keluar".
export default function ErrorPage({ code, embedded = false, onLogin, onLogout }) {
  const page = PAGES[code] || PAGES[500]
  const inRouter = useInRouterContext()
  // Di dalam layout sudah ada h1 (judul halaman), jadi judul galat memakai h2.
  const Heading = embedded ? 'h2' : 'h1'
  const Wrapper = embedded ? 'section' : 'main'

  return (
    <Wrapper
      className={cn(
        'grid place-items-center p-6 text-center',
        embedded ? 'h-full min-h-80' : 'min-h-svh',
      )}
      aria-labelledby="error-title"
    >
      <div className="max-w-md">
        <p className="text-[7rem] leading-none font-bold tracking-tight">{code}</p>
        <Heading id="error-title" className="mt-2 text-xl font-medium">
          {page.title}
        </Heading>
        <p className="mt-2 text-muted-foreground">{page.text}</p>
        {code === 503 && (
          <p className="mt-3 text-sm font-medium text-crit">
            Keadaan darurat? Hubungi 112 sekarang juga.
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          {code === 500 ? (
            <Button variant="outline" onClick={() => window.location.reload()}>
              Muat ulang
            </Button>
          ) : onLogout ? (
            <Button variant="outline" onClick={onLogout}>
              Keluar
            </Button>
          ) : (
            <Button variant="outline" onClick={() => window.history.back()}>
              Kembali
            </Button>
          )}
          {code === 401 && onLogin ? (
            <Button onClick={onLogin}>Masuk</Button>
          ) : (
            <Button asChild>
              {inRouter && code !== 500 ? <Link to="/">Ke Beranda</Link> : <a href="/">Ke Beranda</a>}
            </Button>
          )}
        </div>
      </div>
    </Wrapper>
  )
}
