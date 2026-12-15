import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// Lihat AuthContext.jsx untuk isinya.
export const useAuth = () => useContext(AuthContext)

export const homeOf = (role) => (role === 'admin' ? '/admin' : '/')

// Setelah masuk: kembali ke halaman yang tadi diminta (kalau sesuai peran), atau ke beranda.
export const afterLogin = (role, from) =>
  from && from.startsWith('/admin') === (role === 'admin') ? from : homeOf(role)
