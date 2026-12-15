import { MessagesSquare } from 'lucide-react'
import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cn } from 'cn'
import ChatThread from '../components/chat/ChatThread'
import ConversationList from '../components/chat/ConversationList'
import { lastMessage } from '../components/chat/people'
import EmptyState from '../components/EmptyState'
import { useAuth } from '../context/useAuth'
import { useData } from '../context/useData'
import { conversationsFor } from '../utils/scope'

// Pesan: koordinasi penanggap, admin, dan keluarga; tiap percakapan bisa terkait kejadian SOS.
// Percakapan terpilih ada di URL (?c=chat-1). Di HP tampil bergantian: daftar atau isi chat.
export default function MessagesPage({ sosLink }) {
  const { user } = useAuth()
  const { conversations, markConversationRead } = useData()
  const [params, setParams] = useSearchParams()

  const mine = conversationsFor(user, conversations).sort(
    (a, b) => (lastMessage(b)?.ts || 0) - (lastMessage(a)?.ts || 0),
  )
  const selected = mine.find((c) => c.id === params.get('c')) || null
  const selectedId = selected?.id
  const unread = selected && !selected.read_by.includes(user.id)

  // Tandai dibaca saat dibuka (dan saat pesan baru datang di percakapan yang sedang dibuka).
  useEffect(() => {
    if (selectedId && unread) markConversationRead(selectedId, user.id)
  }, [selectedId, unread, user.id, markConversationRead])

  return (
    <section className="grid h-full min-h-[32rem] gap-4 rounded-xl border bg-card p-4 md:grid-cols-[18rem_1fr]">
      <div className={cn('min-h-0', selected && 'hidden md:flex md:flex-col')}>
        <ConversationList
          conversations={mine}
          selectedId={selected?.id}
          userId={user.id}
          onSelect={(id) => setParams({ c: id })}
        />
      </div>
      <div className={cn('min-h-0 md:border-l md:pl-4', !selected && 'hidden md:block')}>
        {selected ? (
          <ChatThread conv={selected} userId={user.id} onBack={() => setParams({})} sosLink={sosLink} />
        ) : (
          <EmptyState icon={MessagesSquare} title="Pilih percakapan" className="h-full">
            Pesan dengan admin dan keluarga pemakai, terkait kejadian SOS.
          </EmptyState>
        )}
      </div>
    </section>
  )
}
