import { createContext, useContext } from 'react'

export const DataContext = createContext(null)

// Data gelang, kejadian SOS, pengguna, dan penugasan (lihat DataContext.jsx).
export const useData = () => useContext(DataContext)
