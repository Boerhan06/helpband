import { MessagesSquare, Search, Siren } from 'lucide-react'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from 'cn'
import EmptyState from '../EmptyState'
import { useData } from '../../context/useData'
import { timeAgo } from '../../utils/format'
import { isUnread } from '../../utils/scope'
import { lastMessage, memberName, senderName } from './people'

// Kolom kiri: pencarian + daftar percakapan (terbaru di atas).
export default function ConversationList({ conversations, selectedId, userId, onSelect }) {
  const { userName } = useData()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = conversations.filter(
    (c) =>
      !q ||
      `${c.title} ${c.event_id || ''} ${c.members.map((m) => memberName(m, userName)).join(' ')}`.toLowerCase().includes(q),
  )

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="relative">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari percakapan…"
          aria-label="Cari percakapan"
          className="pl-8"
        />
      </div>
      {shown.length === 0 ? (
        <EmptyState icon={MessagesSquare} title={q ? 'Tidak ada yang cocok' : 'Belum ada percakapan'} />
      ) : (
        <ul className="-mx-1 grid min-h-0 gap-1 overflow-y-auto px-1" aria-label="Percakapan">
          {shown.map((c) => {
            const last = lastMessage(c)
            const unread = isUnread(c, userId)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={c.id === selectedId ? 'true' : undefined}
                  className={cn(
                    'grid w-full cursor-pointer gap-0.5 rounded-lg px-3 py-2.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    c.id === selectedId && 'bg-muted',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {c.event_id && <Siren className="size-3.5 shrink-0 text-crit" aria-label="Terkait SOS" />}
                    <span className={cn('truncate text-sm', unread ? 'font-semibold' : 'font-medium')}>{c.title}</span>
                    {last && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{timeAgo(last.ts)}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={cn('truncate text-xs', unread ? 'text-foreground' : 'text-muted-foreground')}>
                      {last ? `${last.from === userId ? 'Kamu' : senderName(c, last.from, userName).split(' (')[0]}: ${last.text}` : 'Belum ada pesan'}
                    </span>
                    {unread && <span className="ml-auto size-2 shrink-0 rounded-full bg-primary" aria-label="Belum dibaca" />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
