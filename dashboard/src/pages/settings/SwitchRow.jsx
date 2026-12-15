import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

// Satu sakelar dalam kartu: judul + keterangan di kiri, sakelar di kanan.
export default function SwitchRow({ id, label, description, checked, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
      <div className="grid gap-1">
        <Label htmlFor={id} className="cursor-pointer">
          {label}
        </Label>
        <p id={`${id}-desc`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} aria-describedby={`${id}-desc`} />
    </div>
  )
}
