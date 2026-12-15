import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  checkCredentials,
  clearOtp,
  clearSession,
  findByEmail,
  makeUsername,
  needsOtp,
  readOtp,
  readSession,
  startOtp,
  verifyOtpCode,
  writeSession,
} from '../services/auth'
import { setTimeZone } from '../utils/format'
import { prefsOf } from '../utils/prefs'
import { AuthContext } from './useAuth'
import { useData } from './useData'

// Sesi masuk (demo). Akun dibaca dari DataProvider, jadi perubahan admin langsung berlaku:
// akun yang dinonaktifkan otomatis keluar.
export function AuthProvider({ children }) {
  const { users, upsertUser, addNotification } = useData()
  const [userId, setUserId] = useState(() => readSession()?.userId ?? null)
  const [otp, setOtp] = useState(readOtp)
  const navigate = useNavigate()

  const account = users.find((u) => u.id === userId && u.status === 'active')
  const user = account
    ? {
        id: account.id,
        name: account.name,
        email: account.email,
        username: account.username,
        phone: account.phone || '',
        role: account.role,
        prefs: prefsOf(account),
      }
    : null
  // Zona waktu tampilan mengikuti preferensi pengguna yang masuk (dipakai formatTime dkk.).
  setTimeZone(user?.prefs.timezone)

  // Mengembalikan { error } | { otp: true } | { user }
  function signIn(login, password, remember, from = null) {
    const result = checkCredentials(users, login, password)
    if (result.error) return result
    if (needsOtp(result.user)) {
      const pending = { userId: result.user.id, email: result.user.email, remember, from }
      startOtp(pending)
      setOtp(readOtp())
      return { otp: true }
    }
    writeSession(result.user.id, remember)
    setUserId(result.user.id)
    return { user: result.user }
  }

  function verifyOtp(code) {
    if (!otp) return { error: 'Sesi verifikasi berakhir. Silakan masuk lagi.' }
    if (!verifyOtpCode(code)) return { error: 'Kode salah. Periksa lagi kode 6 digit.' }
    writeSession(otp.userId, otp.remember)
    clearOtp()
    setOtp(null)
    setUserId(otp.userId)
    return { ok: true, from: otp.from }
  }

  function resendOtp() {
    if (!otp) return
    startOtp(otp)
    setOtp(readOtp())
  }

  function cancelOtp() {
    clearOtp()
    setOtp(null)
  }

  // Selalu kembali ke halaman masuk (bukan 401 di halaman yang sedang dibuka).
  function signOut() {
    clearSession()
    setUserId(null)
    navigate('/masuk', { replace: true })
  }

  // Akun baru berstatus pending sampai disetujui admin.
  function register({ name, email, password }) {
    upsertUser({
      username: makeUsername(users, email),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: '',
      role: 'caregiver',
      status: 'pending',
    })
    addNotification({
      type: 'user',
      title: `Pendaftar baru: ${name.trim()}`,
      body: 'Menunggu persetujuan admin.',
      audience: 'admin',
    })
  }

  // Simulasi tautan reset: hanya berhasil kalau email terdaftar.
  function resetPassword(email, password) {
    const account = findByEmail(users, email)
    if (!account) return { error: 'Tautan reset tidak berlaku untuk email ini.' }
    upsertUser({ id: account.id, password })
    return { ok: true }
  }

  const value = {
    user,
    role: user?.role,
    otp,
    signIn,
    verifyOtp,
    resendOtp,
    cancelOtp,
    signOut,
    register,
    // Simpan sebagian preferensi pengguna yang sedang masuk
    savePrefs: (patch) => account && upsertUser({ id: account.id, prefs: { ...account.prefs, ...patch } }),
    resetPassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
