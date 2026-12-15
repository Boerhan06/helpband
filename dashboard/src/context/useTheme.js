import { createContext, useContext } from 'react'

export const ThemeContext = createContext(null)

// { dark, toggle }
export const useTheme = () => useContext(ThemeContext)
