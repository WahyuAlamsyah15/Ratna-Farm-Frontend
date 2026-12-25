import { useEffect, useRef, useState } from 'react'
import { Move } from 'lucide-react'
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

export default function PetaLokasi({ titik, onPilih }) {
  const wadah = useRef(null)
  const peta = useRef(null)
  const penanda = useRef(null)
  const onPilihRef = useRef(onPilih)
  const sedangGeser = useRef(false)
  const [status, setStatus] = useState('memuat') // memuat | siap | gagal

  useEffect(() => {
    onPilihRef.current = onPilih
  })

  useEffect(() => {
    let batal = false
    let map = null
    muatMapbox()
      .then((mapboxgl) => {
        if (batal) return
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
        map.on('error', (e) => {
          console.error(e.error)
          if (e.error?.status === 401 || e.error?.status === 403) setStatus('gagal')
        })
        peta.current = map
        setStatus('siap')
      })
      .catch((err) => {
        console.error(err)
        if (!batal) setStatus('gagal')
      })

    return () => {
      batal = true
      map?.remove()
      peta.current = null
      penanda.current = null
    }
  }, [])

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

  return (
    <div
      style={{ height: 300, isolation: 'isolate' }}
      className="relative w-full overflow-hidden rounded-2xl bg-zumthor/40 ring-1 ring-zodiac/10"
    >
      <div ref={wadah} className="h-full w-full" />

      {status === 'siap' && (
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 font-inter text-[11px] font-medium text-zodiac shadow-md backdrop-blur-xs">
          <Move size={12} className="shrink-0 text-pelorous" />
          <span>{titik ? 'Geser pin biru atau klik peta untuk presisi titik' : 'Klik peta untuk menandai titik pengantaran'}</span>
        </div>
      )}

      {status !== 'siap' && (
        <p className="absolute inset-0 flex items-center justify-center p-4 text-center font-inter text-xs text-mako">
          {status === 'memuat' ? 'Memuat peta Mapbox...' : 'Peta belum dapat dimuat. Periksa VITE_MAPBOX_TOKEN di .env.'}
        </p>
      )}
    </div>
  )
}
