import { Check, Database, Mail, MapPin, MessageCircle, PlugZap, RadioTower, SearchX, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from 'cn'
import EmptyState from '../../components/EmptyState'
import { useData } from '../../context/useData'

// Ikon generik (bukan logo merek).
const ICON = { telegram: Send, whatsapp: MessageCircle, email: Mail, firebase: Database, mqtt: RadioTower, maps: MapPin }
const FIREBASE = {
  demo: { label: 'Demo', className: 'bg-high-soft text-high', hint: 'Atur VITE_DATA_MODE=firebase di .env' },
  connecting: { label: 'Menghubungkan…', className: 'bg-muted text-muted-foreground', hint: 'Menunggu sinyal' },
  connected: { label: 'Terhubung', className: 'bg-ok-soft text-ok', hint: 'Baca devices/ & sos_events/' },
  error: { label: 'Gagal', className: 'bg-crit-soft text-crit', hint: 'Cek .env & rules Firebase' },
}

// Integrasi (simulasi kecuali Firebase): hubungkan / putuskan, saring, cari.
export default function IntegrationsPage() {
  const { integrations, setIntegration, connectionError } = useData()
  const [query, setQuery] = useState('')
  const [state, setState] = useState('all')
  const [category, setCategory] = useState('all')
  const categories = [...new Set(integrations.map((i) => i.category))]

  const q = query.trim().toLowerCase()
  const shown = integrations.filter(
    (i) =>
      (state === 'all' || (state === 'on') === i.connected) &&
      (category === 'all' || i.category === category) &&
      (!q || `${i.name} ${i.description}`.toLowerCase().includes(q)),
  )

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari integrasi…" aria-label="Cari integrasi" className="h-9 w-full sm:w-60" />
        <Select value={state} onValueChange={setState}>
          <SelectTrigger className="w-40" aria-label="Saring status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua status</SelectItem>
            <SelectItem value="on">Terhubung</SelectItem>
            <SelectItem value="off">Belum terhubung</SelectItem>
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-40" aria-label="Saring kategori">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua kategori</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {shown.length === 0 ? (
        <section className="rounded-xl border bg-card">
          <EmptyState icon={SearchX} title="Tidak ada integrasi">Tidak ada yang cocok dengan pencarian atau saringan.</EmptyState>
        </section>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((i) => {
            const Icon = ICON[i.id] || PlugZap
            const fb = i.id === 'firebase' ? FIREBASE[i.status] || FIREBASE.demo : null
            return (
              <li key={i.id} data-integration={i.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="grid size-10 place-items-center rounded-lg bg-muted">
                    <Icon size={20} />
                  </span>
                  {fb ? (
                    <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium', fb.className)}>{fb.label}</span>
                  ) : (
                    <Button
                      size="sm"
                      variant={i.connected ? 'outline' : 'default'}
                      className="cursor-pointer"
                      aria-label={i.connected ? `Putuskan ${i.name}` : `Hubungkan ${i.name}`}
                      onClick={() => {
                        setIntegration(i.id, !i.connected)
                        toast.success(`${i.name} ${i.connected ? 'diputuskan' : 'terhubung'} (simulasi)`)
                      }}
                    >
                      {i.connected ? (
                        <>
                          <Check /> Terhubung
                        </>
                      ) : (
                        'Hubungkan'
                      )}
                    </Button>
                  )}
                </div>
                <div>
                  <h2 className="font-medium">{i.name}</h2>
                  <p className="text-sm text-muted-foreground">{i.description}</p>
                </div>
                <p className="mt-auto text-xs text-muted-foreground">
                  {i.category}
                  {fb && ` · ${fb.hint}${i.status === 'error' && connectionError ? ` (${connectionError})` : ''}`}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
