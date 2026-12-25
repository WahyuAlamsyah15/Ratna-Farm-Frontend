import { config } from '../config'

const JABODETABEK_BBOX = '106.3,-6.85,107.25,-5.95'

function defaultProximity() {
  return Number.isFinite(config.farmLng) && Number.isFinite(config.farmLat)
    ? `${config.farmLng},${config.farmLat}`
    : '106.96,-6.29'
}

function parseMapboxV6(f, fallback = '') {
  const props = f?.properties ?? {}
  const ctx = props.context ?? {}
  const coords = f?.geometry?.coordinates ?? [
    props.coordinates?.longitude,
    props.coordinates?.latitude,
  ]
  const lng = Number(coords?.[0])
  const lat = Number(coords?.[1])
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

  const kodePosRaw = String(ctx.postcode?.name ?? '').trim()
  const kodePos = /^\d{5}$/.test(kodePosRaw) ? kodePosRaw : ''
  const kota =
    ctx.place?.name || ctx.district?.name || ctx.region?.name || ''
  const judul =
    props.name || ctx.address?.name || ctx.street?.name || fallback
  const sub =
    props.place_formatted ||
    [ctx.locality?.name, kota, kodePos].filter(Boolean).join(', ')
  const nama =
    props.full_address || [judul, sub].filter(Boolean).join(', ') || judul

  const jalan = ctx.address?.name || ctx.street?.name || props.name || ''
  const area = [ctx.neighborhood?.name, ctx.locality?.name].filter(Boolean)
  const unik = [...new Set([jalan, ...area].filter(Boolean))]
  const alamat = unik.length > 0 ? unik.join(', ') : nama

  return {
    id: String(f.id || `${lat},${lng}`),
    judul,
    sub,
    nama,
    alamat,
    kota,
    kodePos,
    lat,
    lng,
  }
}

function parseNominatim(h, fallback = '') {
  const a = h?.address ?? {}
  const lat = Number(h?.lat)
  const lng = Number(h?.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

  const kodePosRaw = String(a.postcode ?? '').trim()
  const kodePos = /^\d{5}$/.test(kodePosRaw) ? kodePosRaw : ''
  const kota =
    a.city || a.town || a.municipality || a.county || a.state_district || ''
  const jalan = a.road
    ? a.house_number
      ? `${a.road} No. ${a.house_number}`
      : a.road
    : ''
  const bagian = [
    jalan,
    a.neighbourhood || a.hamlet,
    a.village || a.suburb,
    a.city_district || a.district,
  ].filter(Boolean)
  const unik = [...new Set(bagian)]
  const nama = h.display_name || fallback
  const alamat =
    unik.length > 0
      ? unik.join(', ')
      : nama.split(',').slice(0, 3).join(',').trim()
  const judul = h.name || jalan || unik[0] || nama.split(',')[0].trim()
  const sub =
    [a.village || a.suburb, a.city_district || a.district, kota, kodePos]
      .filter(Boolean)
      .join(', ') || nama

  return {
    id: String(h.place_id || `${lat},${lng}`),
    judul,
    sub,
    nama,
    alamat,
    kota,
    kodePos,
    lat,
    lng,
  }
}

async function saranMapboxV6(q, signal) {
  if (!config.mapboxToken) return []
  const params = new URLSearchParams({
    q,
    autocomplete: 'true',
    country: 'id',
    language: 'id',
    limit: '5',
    bbox: JABODETABEK_BBOX,
    proximity: defaultProximity(),
    access_token: config.mapboxToken,
  })
  const url = `https://api.mapbox.com/search/geocode/v6/forward?${params}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Mapbox geocoding gagal (${res.status})`)
  const json = await res.json()
  return (json?.features ?? [])
    .map((f) => parseMapboxV6(f, q))
    .filter(Boolean)
}

async function saranNominatim(q, signal) {
  if (!config.nominatimUrl) return []
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '5',
    countrycodes: 'id',
    viewbox: '106.3,-5.95,107.25,-6.85',
    'accept-language': 'id',
  })
  const res = await fetch(`${config.nominatimUrl}/search?${params}`, { signal })
  if (!res.ok) throw new Error(`Nominatim gagal (${res.status})`)
  const data = await res.json()
  return (Array.isArray(data) ? data : [])
    .map((h) => parseNominatim(h, q))
    .filter(Boolean)
}

// Saran alamat autocomplete: coba Mapbox Geocoding v6 dulu, otomatis fallback
// ke Nominatim bila Mapbox error atau mengembalikan 0 hasil (mis. gang/perumahan lokal).
export async function saranAlamat(teks, signal) {
  const q = teks.trim()
  if (q.length < 3) return []

  let errMapbox = null
  if (config.mapboxToken) {
    try {
      const hasil = await saranMapboxV6(q, signal)
      if (hasil.length > 0) return hasil
    } catch (err) {
      if (err.name === 'AbortError') throw err
      errMapbox = err
    }
  }

  if (config.nominatimUrl) {
    try {
      return await saranNominatim(q, signal)
    } catch (err) {
      if (err.name === 'AbortError') throw err
      throw errMapbox || err
    }
  }

  if (errMapbox) throw errMapbox
  return []
}

export async function cariAlamat(teks, signal) {
  const daftar = await saranAlamat(teks, signal)
  return daftar[0] ?? null
}

// Reverse geocoding: koordinat pin -> { alamat, kota, kodePos, nama }
export async function alamatDariTitik({ lat, lng }, signal) {
  if (config.mapboxToken) {
    try {
      const params = new URLSearchParams({
        longitude: String(lng),
        latitude: String(lat),
        language: 'id',
        limit: '1',
        access_token: config.mapboxToken,
      })
      const url = `https://api.mapbox.com/search/geocode/v6/reverse?${params}`
      const res = await fetch(url, { signal })
      if (res.ok) {
        const json = await res.json()
        const parsed = parseMapboxV6(json?.features?.[0])
        if (parsed) return parsed
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err
    }
  }

  if (!config.nominatimUrl) return null
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
    'accept-language': 'id',
  })
  const res = await fetch(`${config.nominatimUrl}/reverse?${params}`, { signal })
  if (!res.ok) throw new Error('Pembacaan alamat gagal')
  const data = await res.json()
  if (!data || data.error) return null
  return parseNominatim(data)
}
