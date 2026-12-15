import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'

// Nilai + tombol salin. multiline untuk potongan kode/JSON.
export default function CopyField({ label, value, multiline = false, placeholder }) {
  const [copied, setCopied] = useState(false)
  const empty = !value

  function copy() {
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopied(true)
        toast.success(`${label} disalin`)
        setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => toast.error('Gagal menyalin. Salin manual.'))
  }

  return (
    <div className="grid gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-start gap-2">
        {multiline ? (
          <pre className="max-h-40 min-w-0 flex-1 overflow-auto rounded-md border bg-muted/50 p-2 font-mono text-xs">{value}</pre>
        ) : (
          <code className={cn('min-w-0 flex-1 truncate rounded-md border bg-muted/50 px-2 py-1.5 font-mono text-sm', empty && 'text-muted-foreground')}>
            {value || placeholder}
          </code>
        )}
        <Button type="button" variant="outline" size="icon" className="size-8 shrink-0 cursor-pointer" onClick={copy} disabled={empty} aria-label={`Salin ${label}`}>
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
    </div>
  )
}
