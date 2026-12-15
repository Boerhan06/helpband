import { HeartHandshake, ShieldUser } from 'lucide-react'
import { PASSWORD_MIN, isEmail } from '../../services/auth'

export const ROLE_META = {
  admin: { label: 'Admin', icon: ShieldUser },
  caregiver: { label: 'Penanggap', icon: HeartHandshake },
}

// Warna status akun + teks (bukan warna saja).
export const STATUS_META = {
  active: { label: 'Aktif', className: 'bg-ok-soft text-ok' },
  invited: { label: 'Diundang', className: 'bg-secondary text-secondary-foreground' },
  pending: { label: 'Menunggu persetujuan', className: 'bg-high-soft text-high' },
  inactive: { label: 'Nonaktif', className: 'bg-offline-soft text-offline' },
}

const norm = (s) => (s || '').trim().toLowerCase()

// Validasi form pengguna. mode: 'add' | 'edit' | 'invite'.
export function validateUser(users, form, mode, selfId = null) {
  const errors = {}
  const others = users.filter((u) => u.id !== selfId)
  if (mode !== 'invite') {
    if (!/^[a-z0-9._-]{3,30}$/.test(form.username)) errors.username = '3–30 karakter: huruf kecil, angka, titik, minus, garis bawah.'
    else if (others.some((u) => norm(u.username) === norm(form.username))) errors.username = 'Username sudah dipakai.'
  }
  if (!form.name.trim()) errors.name = 'Nama wajib diisi.'
  if (!isEmail(form.email)) errors.email = 'Format email tidak valid.'
  else if (others.some((u) => norm(u.email) === norm(form.email))) errors.email = 'Email sudah terdaftar.'
  if (form.phone && !/^[0-9+\-\s]{8,20}$/.test(form.phone)) errors.phone = 'Nomor HP hanya angka, spasi, +, atau -.'
  if (mode === 'add' && form.password.length < PASSWORD_MIN) errors.password = `Password minimal ${PASSWORD_MIN} karakter.`
  return errors
}
