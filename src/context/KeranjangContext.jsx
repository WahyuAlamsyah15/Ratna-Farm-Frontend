import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MIN_KG } from '../data/stok'
import { bulat2 } from '../utils/format'
import {
  ambilKeranjangApi,
  hapusKeranjangApi,
  pakaiApi,
  tambahKeranjangApi,
  ubahKeranjangApi,
} from '../utils/api'
import { useAuth } from './AuthContext'

const KeranjangContext = createContext(null)
const KUNCI = 'ratna-farm-keranjang'
const KUNCI_SESI_CART = 'ratna-farm-cart-session'

const kunciUntuk = (email) => (email ? `${KUNCI}:${email}` : KUNCI)

function bacaAwal(kunci) {
  try {
    const tersimpan = JSON.parse(localStorage.getItem(kunci))
    return Array.isArray(tersimpan) ? tersimpan : []
  } catch {
    return []
  }
}

function bacaCartSession() {
  try {
    const s = localStorage.getItem(KUNCI_SESI_CART)
    return s && /^[0-9a-f-]{36}$/i.test(s) ? s : null
  } catch {
    return null
  }
}

function adaptasiItemCartApi(row) {
  const slug = row.product?.slug ?? String(row.id_produk)
  const idPaket = row.id_paket ?? null
  const labelPaket = row.paket
    ? `Paket ${row.paket.berat_kg} KG (${row.paket.jenis})`
    : row.product?.varian === 'MARINASI'
      ? 'Ready to Cook (Marinasi)'
      : 'Ikan Segar (Utuh / Bersih)'
  return {
    id: idPaket ? `${slug}#paket-${idPaket}` : slug,
    idItem: row.id_item,
    idProduk: row.id_produk,
    idPaket,
    slug,
    varian: labelPaket,
    hargaPerKg: Number(row.harga_satuan ?? row.product?.harga_per_kg ?? 0),
    kg: Number(row.jumlah_kg),
  }
}

export function KeranjangProvider({ children }) {
  const { pengguna, token: customerToken } = useAuth()
  const kunci = kunciUntuk(pengguna?.email)
  const [cartSession, setCartSession] = useState(bacaCartSession)
  const [simpan, setSimpan] = useState(() => ({ kunci, items: pakaiApi ? [] : bacaAwal(kunci) }))
  // Simpan ID item yang TIDAK dicentang agar semua item baru otomatis terpilih
  const [takTerpilih, setTakTerpilih] = useState([])

  if (!pakaiApi && simpan.kunci !== kunci) {
    setSimpan({ kunci, items: bacaAwal(kunci) })
  }

  const items = simpan.items
  const setItems = useCallback((ubah) => {
    setSimpan((s) => ({ ...s, items: typeof ubah === 'function' ? ubah(s.items) : ubah }))
  }, [])

  useEffect(() => {
    if (!pakaiApi) {
      localStorage.setItem(simpan.kunci, JSON.stringify(simpan.items))
    }
  }, [simpan])

  const sinkronDariServer = useCallback(
    (res) => {
      if (res?.cart_session_id) {
        setCartSession(res.cart_session_id)
        localStorage.setItem(KUNCI_SESI_CART, res.cart_session_id)
      }
      if (Array.isArray(res?.data)) {
        const daftar = res.data.map(adaptasiItemCartApi)
        setItems(daftar)
        const idValid = new Set(daftar.map((i) => i.id))
        setTakTerpilih((lama) => lama.filter((id) => idValid.has(id)))
      }
    },
    [setItems],
  )

  useEffect(() => {
    if (!pakaiApi) return
    const ctrl = new AbortController()
    ambilKeranjangApi(cartSession, ctrl.signal)
      .then(sinkronDariServer)
      .catch((err) => {
        if (err.name !== 'AbortError') console.warn('Gagal memuat keranjang dari BE_V2.', err)
      })
    return () => ctrl.abort()
  }, [cartSession, sinkronDariServer])

  async function tambah(item) {
    const key = item.idPaket ? `${item.slug}#paket-${item.idPaket}` : (item.id ?? item.slug)
    setTakTerpilih((lama) => lama.filter((x) => x !== key))

    if (pakaiApi) {
      try {
        const res = await tambahKeranjangApi(
          cartSession,
          {
            id_produk: item.idProduk || undefined,
            slug: item.slug,
            id_paket: item.idPaket ?? null,
            jumlah_kg: bulat2(Math.max(MIN_KG, Number(item.kg))),
          },
          customerToken,
        )
        sinkronDariServer(res)
        return { ok: true }
      } catch (err) {
        if (err.status === 422 && err.data?.sisa_kg != null) {
          return {
            ok: false,
            masalah: [{ sumber: item.slug, sisaKg: Number(err.data.sisa_kg), diminta: Number(err.data.diminta_kg) }],
          }
        }
        return { ok: false, pesan: err.message }
      }
    }

    setItems((lama) => {
      const ada = lama.find((i) => i.id === key)
      if (ada) return lama.map((i) => (i.id === key ? { ...i, kg: bulat2(i.kg + item.kg) } : i))
      return [...lama, { ...item, id: key }]
    })
    return { ok: true }
  }

  async function ubahItem(id, { kg, idPaket, varian, hargaPerKg }) {
    const bersih = bulat2(Math.max(MIN_KG, Number(kg)))
    const target = items.find((i) => i.id === id)
    if (!target) return { ok: false }

    if (pakaiApi) {
      if (!target.idItem) return { ok: false }
      try {
        const res = await ubahKeranjangApi(cartSession, target.idItem, bersih, idPaket)
        sinkronDariServer(res)
        return { ok: true }
      } catch (err) {
        if (err.status === 422 && err.data?.sisa_kg != null) {
          return {
            ok: false,
            masalah: [{ sumber: target.slug, sisaKg: Number(err.data.sisa_kg), diminta: Number(err.data.diminta_kg) }],
          }
        }
        return { ok: false, pesan: err.message }
      }
    }

    const nextPaket = idPaket !== undefined ? idPaket : (target.idPaket ?? null)
    const nextId = nextPaket ? `${target.slug}#paket-${nextPaket}` : target.slug
    setItems((lama) => {
      const duplikat = lama.find((i) => i.id === nextId && i.id !== id)
      if (duplikat) {
        return lama
          .filter((i) => i.id !== id)
          .map((i) => (i.id === nextId ? { ...i, kg: bulat2(i.kg + bersih) } : i))
      }
      return lama.map((i) =>
        i.id === id
          ? {
              ...i,
              id: nextId,
              idPaket: nextPaket,
              kg: bersih,
              ...(varian !== undefined ? { varian } : {}),
              ...(hargaPerKg !== undefined ? { hargaPerKg } : {}),
            }
          : i,
      )
    })
    setTakTerpilih((lama) => lama.map((x) => (x === id ? nextId : x)))
    return { ok: true }
  }

  async function ubahKg(id, kg) {
    return ubahItem(id, { kg })
  }

  async function hapus(id) {
    setTakTerpilih((lama) => lama.filter((x) => x !== id))
    if (pakaiApi) {
      const target = items.find((i) => i.id === id)
      if (!target?.idItem) return
      try {
        const res = await hapusKeranjangApi(cartSession, target.idItem)
        sinkronDariServer(res)
      } catch (err) {
        console.warn('Gagal menghapus item keranjang.', err)
      }
      return
    }
    setItems((lama) => lama.filter((i) => i.id !== id))
  }

  const terpilih = useMemo(
    () => new Set(items.filter((i) => !takTerpilih.includes(i.id)).map((i) => i.id)),
    [items, takTerpilih],
  )
  const itemsTerpilih = useMemo(
    () => items.filter((i) => terpilih.has(i.id)),
    [items, terpilih],
  )
  const semuaTerpilih = items.length > 0 && itemsTerpilih.length === items.length

  function togglePilih(id) {
    setTakTerpilih((lama) =>
      lama.includes(id) ? lama.filter((x) => x !== id) : [...lama, id],
    )
  }

  function togglePilihSemua() {
    setTakTerpilih(semuaTerpilih ? items.map((i) => i.id) : [])
  }

  async function hapusTerpilih() {
    const dipilih = items.filter((i) => terpilih.has(i.id))
    if (dipilih.length === 0) return

    if (pakaiApi) {
      let lastRes = null
      for (const it of dipilih) {
        if (!it.idItem) continue
        try {
          lastRes = await hapusKeranjangApi(cartSession, it.idItem)
        } catch (err) {
          console.warn('Gagal menghapus item yang sudah di-checkout.', err)
        }
      }
      if (lastRes) sinkronDariServer(lastRes)
      else setItems((lama) => lama.filter((i) => !terpilih.has(i.id)))
      return
    }

    setItems((lama) => lama.filter((i) => !terpilih.has(i.id)))
  }

  function kosongkan() {
    setItems([])
    setTakTerpilih([])
    if (pakaiApi) {
      localStorage.removeItem(KUNCI_SESI_CART)
      setCartSession(null)
    }
  }

  const subtotal = Math.round(items.reduce((jumlah, i) => jumlah + i.hargaPerKg * i.kg, 0))
  const subtotalTerpilih = Math.round(
    itemsTerpilih.reduce((jumlah, i) => jumlah + i.hargaPerKg * i.kg, 0),
  )

  return (
    <KeranjangContext.Provider
      value={{
        items,
        cartSession,
        terpilih,
        itemsTerpilih,
        semuaTerpilih,
        togglePilih,
        togglePilihSemua,
        tambah,
        ubahKg,
        ubahItem,
        hapus,
        hapusTerpilih,
        kosongkan,
        subtotal,
        subtotalTerpilih,
      }}
    >
      {children}
    </KeranjangContext.Provider>
  )
}

export function useKeranjang() {
  return useContext(KeranjangContext)
}
