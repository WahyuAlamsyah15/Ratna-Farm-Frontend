import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function TombolTema({ tampilLabel = false, className = '' }) {
  const { gelap, toggleTema } = useTheme()
  const label = gelap ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'

  return (
    <button
      type="button"
      onClick={toggleTema}
      aria-label={label}
      title={label}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg p-2 text-zodiac transition hover:bg-zumthor active:scale-95 ${className}`}
    >
      {gelap ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
      {tampilLabel && (
        <span className="font-jakarta text-xs font-semibold">
          {gelap ? 'Mode Terang' : 'Mode Gelap'}
        </span>
      )}
    </button>
  )
}
