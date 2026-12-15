// Nama anggota percakapan: pengguna (id) atau kontak luar { id, name, relation }.
export function memberName(member, userName) {
  return typeof member === 'string' ? userName(member) : member.name
}

export function senderName(conv, from, userName) {
  const external = conv.members.find((m) => typeof m !== 'string' && m.id === from)
  return external ? `${external.name} (${external.relation})` : userName(from)
}

export const initials = (name) =>
  (name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

export const lastMessage = (conv) => conv.messages[conv.messages.length - 1]
