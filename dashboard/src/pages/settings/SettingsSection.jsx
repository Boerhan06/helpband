import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

// Kerangka satu sub-halaman pengaturan: judul, keterangan, garis, lalu form.
// onSubmit diberikan → isi dibungkus <form> dengan tombol simpan di bawahnya.
export default function SettingsSection({ title, description, onSubmit, saveLabel = 'Simpan', children }) {
  const body = (
    <>
      {children}
      {onSubmit && (
        <div>
          <Button type="submit" className="cursor-pointer">
            {saveLabel}
          </Button>
        </div>
      )}
    </>
  )
  return (
    <section aria-labelledby="settings-title" className="grid gap-4">
      <div>
        <h2 id="settings-title" className="text-lg font-semibold">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Separator />
      {onSubmit ? (
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit()
          }}
        >
          {body}
        </form>
      ) : (
        <div className="grid gap-5">{body}</div>
      )}
    </section>
  )
}
