import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const KUNCI_TEMA = 'ratna-farm-tema'

function temaAwal() {
  if (typeof window === 'undefined') return 'light'
  try {
    const tersimpan = localStorage.getItem(KUNCI_TEMA)
    if (tersimpan === 'dark' || tersimpan === 'light') return tersimpan
  } catch {
    // Abaikan jika storage dibatasi
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const ThemeContext = createContext(null)

function terapkanTema(tema) {
  const gelap = tema === 'dark'
  document.documentElement.classList.toggle('dark', gelap)
  document.documentElement.dataset.theme = tema
  try {
    localStorage.setItem(KUNCI_TEMA, tema)
  } catch {
    // Abaikan jika storage penuh/terkunci
  }
}

export function ThemeProvider({ children }) {
  const [tema, setTema] = useState(temaAwal)
  const gelap = tema === 'dark'

  useEffect(() => {
    terapkanTema(tema)
  }, [tema])

  const toggleTema = useCallback(() => {
    setTema((t) => {
      const baru = t === 'dark' ? 'light' : 'dark'
      terapkanTema(baru)
      return baru
    })
  }, [])

  return (
    <ThemeContext.Provider value={{ tema, gelap, setTema, toggleTema }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
