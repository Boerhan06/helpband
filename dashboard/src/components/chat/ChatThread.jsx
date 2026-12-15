import { ArrowLeft, Send, Siren } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from 'cn'
import { useData } from '../../context/useData'
import { formatTime } from '../../utils/format'
import { initials, memberName, senderName } from './people'

// Kolom kanan: judul percakapan, pesan, dan kotak kirim.
// sosLink(eventId) → tujuan tautan kejadian SOS terkait.
export default function ChatThread({ conv, userId, onBack, sosLink }) {
  const { userName, sendMessage } = useData()
  const [text, setText] = useState('')
  const end = useRef(null)
  const count = conv.messages.length

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [conv.id, count])

  function submit(e) {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    sendMessage(conv.id, t, userId)
    setText('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b pb-3">
        <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={onBack} aria-label="Kembali ke daftar percakapan">
          <ArrowLeft />
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium">{conv.title}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {conv.members.map((m) => (m === userId ? 'Kamu' : memberName(m, userName))).join(', ')}
          </p>
        </div>
        {conv.event_id && (
          <Button asChild variant="outline" size="sm">
            <Link to={sosLink(conv.event_id)}>
              <Siren className="text-crit" /> {conv.event_id}
            </Link>
          </Button>
        )}
      </div>

      <ol className="flex min-h-48 flex-1 flex-col gap-3 overflow-y-auto py-4" aria-label="Pesan" aria-live="polite">
        {conv.messages.map((m) => {
          const mine = m.from === userId
          const name = senderName(conv, m.from, userName)
          return (
            <li key={m.id} className={cn('flex max-w-[85%] gap-2', mine && 'flex-row-reverse self-end')}>
              {!mine && (
                <Avatar className="size-7">
                  <AvatarFallback className="text-[11px]">{initials(name.split(' (')[0])}</AvatarFallback>
                </Avatar>
              )}
              <div className={cn('rounded-2xl px-3 py-2 text-sm', mine ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-muted')}>
                {!mine && <p className="mb-0.5 text-xs font-medium">{name}</p>}
                <p className="whitespace-pre-line">{m.text}</p>
                <p className={cn('mt-1 text-[11px]', mine ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                  {formatTime(m.ts)}
                </p>
              </div>
            </li>
          )
        })}
        <li ref={end} aria-hidden="true" />
      </ol>

      <form onSubmit={submit} className="flex gap-2 border-t pt-3">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tulis pesan…"
          aria-label="Tulis pesan"
          maxLength={1000}
        />
        <Button type="submit" disabled={!text.trim()} className="cursor-pointer">
          <Send /> Kirim
        </Button>
      </form>
    </div>
  )
}
