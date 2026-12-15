import { createContext, useContext } from 'react'

export const RespondContext = createContext(null)

// { respond(event), resolve(event) }; null di tampilan admin (hanya lihat).
export const useRespond = () => useContext(RespondContext)
