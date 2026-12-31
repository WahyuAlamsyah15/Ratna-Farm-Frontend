import { useEffect, useRef, useState } from 'react'
import { AlertCircle, MapPin, Move, RefreshCw } from 'lucide-react'
import { config } from '../../config'
import { TITIK_FARM } from '../../data/pengiriman'

// Mapbox baru diunduh saat peta dibutuhkan, supaya halaman lain tetap ringan
async function muatMapbox() {
  if (!config.mapboxToken) throw new Error('VITE_MAPBOX_TOKEN belum diisi di .env')
  if (!config.mapboxStyle) throw new Error('VITE_MAPBOX_STYLE belum diisi di .env')
  const [{ default: mapboxgl }] = await Promise.all([
    import('mapbox-gl'),
    import('mapbox-gl/dist/mapbox-gl.css'),
  ])
  return mapboxgl
}

function pinFarm() {
  const el = document.createElement('div')
  el.style.cssText =
    'width:16px;height:16px;border-radius:50%;background:#102d5a;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,.35);pointer-events:none'
  const label = document.createElement('span')
  label.textContent = 'Ratna Farm'
  label.style.cssText =
    'position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);white-space:nowrap;padding:2px 7px;border-radius:6px;background:#ffffff;color:#102d5a;font-size:10px;font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,.18)'
  el.appendChild(label)
  return el
}

// Pin tujuan yang besar & mudah digeser dengan mouse maupun sentuhan layar
function pinTujuan() {
  const el = document.createElement('div')
  el.style.cssText =
    'position:relative;width:28px;height:28px;border-radius:50%;background:#3caabd;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(16,45,90,.4);cursor:grab;pointer-events:auto;touch-action:none;display:flex;align-items:center;justify-content:center'
  const dot = document.createElement('span')
  dot.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#ffffff'
  el.appendChild(dot)
  return el
}

export default function PetaLokasi({ titik, rute = null, onPilih }) {
  const wadah = useRef(null)
  const peta = useRef(null)
  const mapboxRef = useRef(null)
  const penanda = useRef(null)
  const onPilihRef = useRef(onPilih)
  const sedangGeser = useRef(false)
  const [status, setStatus] = useState('memuat') // memuat | siap | gagal
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    onPilihRef.current = onPilih
  })

  useEffect(() => {
    let batal = false
    let map = null
    let batasWaktu = null

    const tandaiSiap = () => {
      if (batal) return
      clearTimeout(batasWaktu)
      setStatus('siap')
    }

    setStatus('memuat')
    muatMapbox()
      .then((mapboxgl) => {
        if (batal || !wadah.current) return
        mapboxRef.current = mapboxgl

        map = new mapboxgl.Map({
          accessToken: config.mapboxToken,
          container: wadah.current,
          style: config.mapboxStyle,
          language: 'id',
          center: [TITIK_FARM.lng, TITIK_FARM.lat],
          zoom: 11,
          maxZoom: 19,
          dragRotate: false,
          pitchWithRotate: false,
          cooperativeGestures: true,
          locale: {
            'ScrollZoomBlocker.CtrlMessage': 'Tekan Ctrl sambil menggulir untuk memperbesar peta',
            'ScrollZoomBlocker.CmdMessage': 'Tekan ⌘ sambil menggulir untuk memperbesar peta',
            'TouchPanBlocker.Message': 'Gunakan dua jari untuk menggeser peta',
          },
        })
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right')

        new mapboxgl.Marker({ element: pinFarm() })
          .setLngLat([TITIK_FARM.lng, TITIK_FARM.lat])
          .addTo(map)

        const elTujuan = pinTujuan()
        penanda.current = new mapboxgl.Marker({ element: elTujuan, draggable: true })
        penanda.current.on('dragstart', () => {
          sedangGeser.current = true
          elTujuan.style.cursor = 'grabbing'
        })
        penanda.current.on('dragend', () => {
          elTujuan.style.cursor = 'grab'
          const pos = penanda.current.getLngLat()
          onPilihRef.current({ lat: pos.lat, lng: pos.lng })
          setTimeout(() => {
            sedangGeser.current = false
          }, 100)
        })

        map.on('click', (e) => onPilihRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng }))
        map.once('load', tandaiSiap)
        map.on('error', (e) => {
          console.error(e.error)
          if (e.error?.status === 401 || e.error?.status === 403) {
            clearTimeout(batasWaktu)
            if (!batal) setStatus('gagal')
          }
        })
        peta.current = map
        // Fallback aman bila koneksi lambat agar overlay tidak macet selamanya
        batasWaktu = setTimeout(tandaiSiap, 10000)
      })
      .catch((err) => {
        console.error(err)
        if (!batal) setStatus('gagal')
      })

    return () => {
      batal = true
      clearTimeout(batasWaktu)
      map?.remove()
      peta.current = null
      penanda.current = null
    }
  }, [percobaan])

  useEffect(() => {
    const map = peta.current
    if (!map) return
    if (titik) {
      penanda.current.setLngLat([titik.lng, titik.lat]).addTo(map)
      if (!sedangGeser.current) {
        map.flyTo({
          center: [titik.lng, titik.lat],
          zoom: Math.max(map.getZoom(), 15),
          duration: 450,
          essential: true,
        })
      }
    } else {
      penanda.current.remove()
    }
  }, [titik, status])

  // Gambar jalur jalan raya aktual dari Ratna Farm ke titik tujuan
  useEffect(() => {
    const map = peta.current
    const mapboxgl = mapboxRef.current
    if (!map || !mapboxgl || status !== 'siap') return

    const gambar = () => {
      const SOURCE_ID = 'rute-pengiriman'
      const OUTLINE_ID = 'rute-pengiriman-outline'
      const LINE_ID = 'rute-pengiriman-line'
      const adaRute = Array.isArray(rute) && rute.length >= 2

      const data = adaRute
        ? {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: rute },
          }
        : { type: 'FeatureCollection', features: [] }

      const existing = map.getSource(SOURCE_ID)
      if (existing) {
        existing.setData(data)
      } else {
        map.addSource(SOURCE_ID, { type: 'geojson', data })
        map.addLayer({
          id: OUTLINE_ID,
          type: 'line',
          source: SOURCE_ID,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.85 },
        })
        map.addLayer({
          id: LINE_ID,
          type: 'line',
          source: SOURCE_ID,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#3caabd', 'line-width': 4.5 },
        })
      }

      if (adaRute && !sedangGeser.current) {
        const bounds = new mapboxgl.LngLatBounds()
        for (const coord of rute) bounds.extend(coord)
        map.fitBounds(bounds, {
          padding: { top: 56, right: 44, bottom: 44, left: 44 },
          maxZoom: 15,
          duration: 500,
        })
      }
    }

    if (map.isStyleLoaded()) {
      gambar()
      return undefined
    }
    map.once('style.load', gambar)
    return () => map.off('style.load', gambar)
  }, [rute, status])

  const memuat = status === 'memuat'
  const siap = status === 'siap'

  return (
    <div
      style={{ height: 300, isolation: 'isolate' }}
      aria-busy={memuat}
      className="relative w-full overflow-hidden rounded-2xl bg-[#edf2f7] ring-1 ring-zodiac/10"
    >
      <div
        ref={wadah}
        className={`h-full w-full transition-opacity duration-500 ${siap ? 'opacity-100' : 'opacity-0'}`}
      />

      {siap && (
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 font-inter text-[11px] font-medium text-zodiac shadow-md backdrop-blur-xs">
          <Move size={12} className="shrink-0 text-pelorous" />
          <span>{titik ? 'Geser pin biru atau klik peta untuk presisi titik' : 'Klik peta untuk menandai titik pengantaran'}</span>
        </div>
      )}

      {/* Blurred map preview yang otomatis memudar mulus saat peta asli selesai fokus */}
      <div
        aria-hidden={!memuat}
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center transition-all duration-500 ${
          memuat ? 'scale-100 opacity-100' : 'pointer-events-none scale-105 opacity-0'
        }`}
      >
        <svg
          viewBox="0 0 600 300"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 animate-pulse blur-[4px]"
        >
          <rect width="600" height="300" fill="#eef3f8" />
          {/* Area taman & ruang hijau */}
          <path d="M25 25 L145 18 L160 95 L40 110 Z" fill="#d5eedb" />
          <path d="M410 170 L555 150 L580 265 L430 275 Z" fill="#d5eedb" />
          <circle cx="290" cy="65" r="34" fill="#d8f0de" />
          {/* Aliran sungai / danau */}
          <path
            d="M-20 230 C110 215, 195 165, 290 190 C385 215, 470 115, 620 95"
            fill="none"
            stroke="#c2e2f2"
            strokeWidth="22"
            strokeLinecap="round"
          />
          {/* Blok bangunan ringan */}
          <rect x="195" y="110" width="52" height="34" rx="6" fill="#e1e8f0" />
          <rect x="330" y="95" width="66" height="40" rx="6" fill="#e1e8f0" />
          <rect x="85" y="160" width="70" height="44" rx="6" fill="#e1e8f0" />
          <rect x="260" y="215" width="84" height="44" rx="6" fill="#e1e8f0" />
          {/* Jalan sekunder */}
          <path
            d="M0 78 L600 112 M0 155 L600 142 M130 0 L175 300 M325 0 L295 300 M470 0 L435 300"
            stroke="#ffffff"
            strokeWidth="6"
            fill="none"
          />
          {/* Jalan arteri & tol utama */}
          <path
            d="M-10 275 C140 200, 260 145, 405 110 C485 90, 545 45, 610 25"
            stroke="#fde293"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M-10 40 C160 85, 295 130, 610 235"
            stroke="#ffffff"
            strokeWidth="10"
            strokeLinecap="round"
            fill="none"
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 bg-white/25 backdrop-blur-[2px]" />

        <div className="relative flex flex-col items-center gap-2.5">
          <span className="relative flex h-12 w-12 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-pelorous/30" />
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-zodiac text-white shadow-lg ring-4 ring-white/90">
              <MapPin size={18} />
            </span>
          </span>
          <span className="rounded-full bg-white/90 px-3.5 py-1 font-jakarta text-[11px] font-bold text-zodiac shadow-md ring-1 ring-zodiac/10 backdrop-blur-md">
            Memuat peta...
          </span>
        </div>
      </div>

      {/* Tampilan error rapi dengan tombol muat ulang */}
      {status === 'gagal' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-zumthor/70 p-4 backdrop-blur-[2px]">
          <div className="flex max-w-xs flex-col items-center rounded-2xl bg-white px-5 py-4 text-center shadow-lg ring-1 ring-thunderbird/15">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-thunderbird/10 text-thunderbird">
              <AlertCircle size={19} />
            </span>
            <p className="mt-2.5 font-jakarta text-xs font-bold text-zodiac">
              Peta belum dapat dimuat
            </p>
            <p className="mt-1 font-inter text-[11px] leading-relaxed text-mako">
              Periksa koneksi internet Anda atau coba muat ulang peta. Anda tetap bisa mencari alamat di kolom atas.
            </p>
            <button
              type="button"
              onClick={() => setPercobaan((n) => n + 1)}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zodiac px-3.5 py-2 font-jakarta text-[11px] font-bold text-white transition hover:brightness-125"
            >
              <RefreshCw size={12} />
              Muat Ulang Peta
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
