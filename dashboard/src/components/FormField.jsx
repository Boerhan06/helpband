import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Label + isian + pesan galat. `extra` tampil di kanan label (misalnya "Lupa password?").
export function FormField({ id, label, error, extra, children }) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {extra}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

// Input teks yang terhubung ke pesan galatnya.
export function TextInput({ id, error, ...props }) {
  return (
    <Input
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      {...props}
    />
  )
}

// Input password dengan tombol tampil/sembunyikan.
export function PasswordInput({ id, error, ...props }) {
  const [shown, setShown] = useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <div className="relative">
      <TextInput id={id} error={error} type={shown ? 'text' : 'password'} className="pr-10" {...props} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? 'Sembunyikan password' : 'Tampilkan password'}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 grid w-10 cursor-pointer place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Icon size={16} />
      </button>
    </div>
  )
}
