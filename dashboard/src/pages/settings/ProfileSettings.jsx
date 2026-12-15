import { useState } from 'react'
import { toast } from 'sonner'
import { Textarea } from '@/components/ui/textarea'
import { FormField, TextInput } from '../../components/FormField'
import { validateUser } from '../../components/users/userMeta'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'
import SettingsSection from './SettingsSection'

const BIO_MAX = 160

export default function ProfileSettings() {
  const { user, savePrefs } = useAuth()
  const { users, upsertUser } = useData()
  const [form, setForm] = useState({
    username: user.username,
    name: user.name,
    email: user.email,
    phone: user.phone,
    bio: user.prefs.bio,
  })
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }

  function save() {
    const found = validateUser(users, form, 'edit', user.id)
    if (form.bio.length > BIO_MAX) found.bio = `Bio maksimal ${BIO_MAX} karakter.`
    setErrors(found)
    if (Object.keys(found).length) return toast.error('Periksa lagi isian yang ditandai')
    upsertUser({
      id: user.id,
      username: form.username.trim(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
    })
    savePrefs({ bio: form.bio.trim() })
    toast.success('Profil disimpan')
  }

  return (
    <SettingsSection title="Profil" description="Identitas dan kontak darurat." onSubmit={save} saveLabel="Simpan">
      <FormField id="p-username" label="Username" error={errors.username}>
        <TextInput id="p-username" value={form.username} onChange={set('username')} error={errors.username} autoComplete="username" />
      </FormField>
      <FormField id="p-name" label="Nama" error={errors.name}>
        <TextInput id="p-name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
      </FormField>
      <FormField id="p-email" label="Email" error={errors.email}>
        <TextInput id="p-email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
      </FormField>
      <FormField id="p-phone" label="HP Darurat" error={errors.phone}>
        <TextInput id="p-phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="0812 3456 7890" autoComplete="tel" />
      </FormField>
      <FormField id="p-bio" label="Bio" error={errors.bio}>
        <Textarea
          id="p-bio"
          value={form.bio}
          onChange={set('bio')}
          rows={3}
          placeholder="Contoh: Perawat, siaga malam hari."
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={errors.bio ? 'p-bio-error' : 'p-bio-count'}
        />
      </FormField>
      <p id="p-bio-count" className="-mt-3 text-sm text-muted-foreground tabular-nums">
        {form.bio.length}/{BIO_MAX} karakter
      </p>
    </SettingsSection>
  )
}
