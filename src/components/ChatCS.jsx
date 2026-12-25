import { useState } from 'react'
import { Headset, X } from 'lucide-react'
import PanelBot from './Bot/PanelBot'

export default function ChatCS() {
  const [buka, setBuka] = useState(false)

  return (
    <>
      <PanelBot buka={buka} onTutup={() => setBuka(false)} />

      {/* Di mobile tampil ringkas di atas sticky bar agar tidak menutupi tombol checkout */}
      <button
        type="button"
        onClick={() => setBuka(!buka)}
        aria-expanded={buka}
        aria-label={buka ? 'Tutup chat' : 'Tanya CS Ratna Farm'}
        className="group fixed bottom-20 right-4 z-40 flex cursor-pointer items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-pelorous focus-visible:ring-offset-2 sm:bottom-6 sm:right-6"
      >
        <span className="hidden rounded-xl bg-zodiac px-3 py-1.5 font-jakarta text-xs font-semibold text-white shadow-lg transition group-hover:brightness-125 group-active:scale-95 sm:inline-block">
          Tanya CS Ratna Farm 👋
        </span>
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg transition duration-200 group-hover:scale-105 group-hover:brightness-110 group-active:scale-95 ${
            buka ? 'bg-zodiac' : 'bg-pelorous'
          }`}
        >
          {buka ? <X size={22} /> : <Headset size={22} />}
        </span>
      </button>
    </>
  )
}
