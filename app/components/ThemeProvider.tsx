'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'blue' | 'skylar' | 'day' | 'night'

const ThemeContext = createContext<{
  theme: Theme
  setTheme: (theme: Theme) => void
}>({
  theme: 'day',
  setTheme: () => null,
})

export const useTheme = () => useContext(ThemeContext)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('day')

  useEffect(() => {
    const stored = localStorage.getItem('theme') as Theme
    if (stored) {
      setTheme(stored)
      document.documentElement.classList.remove('blue', 'skylar', 'day', 'night')
      if (stored === 'blue') {
        document.documentElement.classList.add('blue')
      } else if (stored === 'skylar') {
        document.documentElement.classList.add('skylar')
      } else if (stored === 'day') {
        document.documentElement.classList.add('day')
      } else if (stored === 'night') {
        document.documentElement.classList.add('night')
      }
    } else {
      // Default to light mode
      document.documentElement.classList.remove('blue', 'skylar', 'day', 'night')
      document.documentElement.classList.add('day')
    }
  }, [])

  const updateTheme = (newTheme: Theme) => {
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.remove('blue', 'skylar', 'day', 'night')
    if (newTheme === 'blue') {
      document.documentElement.classList.add('blue')
    } else if (newTheme === 'skylar') {
      document.documentElement.classList.add('skylar')
    } else if (newTheme === 'day') {
      document.documentElement.classList.add('day')
    } else if (newTheme === 'night') {
      document.documentElement.classList.add('night')
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme: updateTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}