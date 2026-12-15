import { FileUp, Upload } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useData } from '../../context/useData'
import { parseCsv, unguard } from '../../utils/csv'
import { IMPORT_REQUIRED, eventsFromCsv } from './sosExport'

const MAX_BYTES = 1024 * 1024 // 1 MB cukup untuk ribuan kejadian

// Impor kejadian SOS dari CSV (format sama dengan Ekspor CSV). Hanya mode demo:
// mode firebase tidak boleh menulis data kejadian.
export default function ImportCsvDialog() {
  const { mode, deviceIds, importEvents } = useData()
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState(null) // { name, events, errors }

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_BYTES) {
      setResult({ name: file.name, events: [], errors: ['File lebih dari 1 MB.'] })
      return
    }
    const text = await file.text()
    setResult({ name: file.name, ...eventsFromCsv(parseCsv(text), deviceIds, unguard) })
  }

  function submit() {
    const added = importEvents(result.events)
    const skipped = result.events.length - added
    toast.success(`${added} kejadian diimpor` + (skipped ? `; ${skipped} dilewati karena ID sudah ada` : ''))
    setOpen(false)
    setResult(null)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) setResult(null)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 cursor-pointer">
          <Upload /> Impor CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Impor kejadian SOS</DialogTitle>
          <DialogDescription>
            Pakai format yang sama dengan Ekspor CSV. Kolom wajib: {IMPORT_REQUIRED.join(', ')}.
          </DialogDescription>
        </DialogHeader>
        {mode !== 'demo' ? (
          <p role="alert" className="rounded-md bg-high-soft px-3 py-2 text-sm text-high">
            Impor hanya tersedia di mode demo. Mode Firebase hanya membaca data dari gelang.
          </p>
        ) : (
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="csv-file">File CSV</Label>
              <Input id="csv-file" type="file" accept=".csv,text/csv" onChange={onFile} className="cursor-pointer" />
            </div>
            {result && (
              <div className="grid gap-2 rounded-md border p-3 text-sm" role="status">
                <p className="flex items-center gap-2 font-medium">
                  <FileUp size={16} /> {result.name}: {result.events.length} baris siap diimpor
                </p>
                {result.errors.length > 0 && (
                  <ul className="max-h-32 list-disc overflow-y-auto pl-5 text-xs text-destructive">
                    {result.errors.slice(0, 20).map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                    {result.errors.length > 20 && <li>…dan {result.errors.length - 20} lainnya</li>}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <Button onClick={submit} disabled={!result?.events.length}>
            Impor {result?.events.length ? `${result.events.length} kejadian` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
