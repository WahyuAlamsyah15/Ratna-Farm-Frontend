import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, ArrowLeft, ShieldCheck, Clock, ShoppingBag, Pencil, X } from 'lucide-react'
import { useKeranjang } from '../../context/KeranjangContext'
import { useProduk } from '../../context/ProdukContext'
import { cekStok, kgMaksimal, isMarinasi, LAMA_PO_HARI } from '../../data/stok'
import { fmtKg, rupiah } from '../../utils/format'
import Modal from '../Checkout/Modal'
import InputJumlah from './InputJumlah'
import PopupStok from './PopupStok'

const kolom = 'md:grid-cols-[auto_minmax(0,2.3fr)_1fr_1.1fr_1fr_auto]'

function ModalEditItem({ item, produk, itemsLain, semuaProduk, onSimpan, onTutup }) {
  const paketEceran = produk?.detail?.eceran ?? []
  const paketGrosir = produk?.detail?.grosir ?? []
  const semuaPaket = [...paketEceran, ...paketGrosir]
  const punyaPaket = semuaPaket.length > 0

  const paketAwal = semuaPaket.find(
    (p) => (item.idPaket != null && p.id_paket === item.idPaket) || false,
  )

  const [modePaket, setModePaket] = useState(Boolean(paketAwal))
  const [paketKg, setPaketKg] = useState(paketAwal?.kg ?? semuaPaket[0]?.kg ?? 1)
  const [jumlahPaket, setJumlahPaket] = useState(
    paketAwal ? Math.max(1, Math.round(item.kg / paketAwal.kg)) : 1,
  )
  const [beratBebas, setBeratBebas] = useState(item.kg)
  const [galat, setGalat] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  const paketDipilih = modePaket ? semuaPaket.find((p) => p.kg === paketKg) ?? semuaPaket[0] : null
  const kgFinal = paketDipilih ? paketDipilih.kg * jumlahPaket : beratBebas
  const hargaPerKgFinal = paketDipilih
    ? Math.round(paketDipilih.harga / paketDipilih.kg)
    : Number(produk?.harga ?? item.hargaPerKg)
  const totalFinal = paketDipilih ? paketDipilih.harga * jumlahPaket : Math.round(hargaPerKgFinal * kgFinal)

  async function simpan(e) {
    e.preventDefault()
    if (menyimpan) return
    setGalat('')
    const cek = cekStok([...itemsLain, { slug: item.slug, kg: kgFinal }], semuaProduk)
    if (!cek.valid) {
      const m = cek.masalah[0]
      setGalat(`Stok tersisa ${fmtKg(m.sisaKg)} kg (total segar + marinasi). Kurangi beratnya.`)
      return
    }
    setMenyimpan(true)
    const res = await onSimpan({
      kg: kgFinal,
      idPaket: paketDipilih ? (paketDipilih.id_paket ?? null) : null,
      hargaPerKg: hargaPerKgFinal,
      varian: paketDipilih
        ? `Paket ${paketDipilih.kg} KG • ${produk?.detail?.varian || 'Ikan Segar'}`
        : (produk?.varianKeranjang || produk?.detail?.varian || item.varian),
    })
    setMenyimpan(false)
    if (res && !res.ok) {
      setGalat(res.masalah ? `Stok hanya tersisa ${fmtKg(res.masalah[0].sisaKg)} kg.` : (res.pesan || 'Gagal mengubah item.'))
      return
    }
    onTutup()
  }

  return (
    <Modal onTutup={onTutup} lebar={440}>
      <form onSubmit={simpan} className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-jakarta text-[10px] font-bold uppercase tracking-wide text-pelorous">
              Edit Item Keranjang
            </p>
            <h3 className="font-jakarta text-base font-extrabold text-zodiac">{produk?.nama ?? item.slug}</h3>
          </div>
          <button type="button" aria-label="Tutup" onClick={onTutup} className="text-mako hover:text-zodiac">
            <X size={18} />
          </button>
        </div>

        {punyaPaket && (
          <div className="mt-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModePaket(true)}
                className={`flex-1 rounded-lg px-3 py-2 font-jakarta text-xs font-bold transition ${
                  modePaket ? 'bg-zodiac text-white' : 'bg-zumthor text-zodiac hover:bg-pelorous/15'
                }`}
              >
                Pilih Paket
              </button>
              <button
                type="button"
                onClick={() => setModePaket(false)}
                className={`flex-1 rounded-lg px-3 py-2 font-jakarta text-xs font-bold transition ${
                  !modePaket ? 'bg-zodiac text-white' : 'bg-zumthor text-zodiac hover:bg-pelorous/15'
                }`}
              >
                Berat Bebas (/ kg)
              </button>
            </div>

            {modePaket && (
              <div className="mt-3 max-h-48 space-y-2.5 overflow-y-auto pr-1">
                {paketEceran.length > 0 && (
                  <div>
                    <p className="font-jakarta text-[9px] font-bold uppercase text-mako">Eceran</p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      {paketEceran.map((p) => (
                        <button
                          key={`e-${p.kg}`}
                          type="button"
                          onClick={() => setPaketKg(p.kg)}
                          className={`rounded-lg px-2.5 py-2 text-left transition ${
                            paketKg === p.kg ? 'bg-zodiac text-white' : 'bg-zumthor/70 text-zodiac hover:bg-zumthor'
                          }`}
                        >
                          <p className="font-jakarta text-xs font-extrabold">{p.kg} KG</p>
                          <p className={`font-inter text-[10px] ${paketKg === p.kg ? 'text-white/80' : 'text-mako'}`}>
                            {rupiah(p.harga)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {paketGrosir.length > 0 && (
                  <div>
                    <p className="font-jakarta text-[9px] font-bold uppercase text-mako">Grosir &amp; Resto</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {paketGrosir.map((p) => (
                        <button
                          key={`g-${p.kg}`}
                          type="button"
                          onClick={() => setPaketKg(p.kg)}
                          className={`rounded-lg px-2.5 py-2 text-left transition ${
                            paketKg === p.kg ? 'bg-zodiac text-white' : 'bg-zumthor/70 text-zodiac hover:bg-zumthor'
                          }`}
                        >
                          <p className="font-jakarta text-xs font-extrabold">{p.kg} KG</p>
                          <p className={`font-inter text-[10px] ${paketKg === p.kg ? 'text-white/80' : 'text-mako'}`}>
                            {rupiah(p.harga)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between rounded-xl bg-zumthor/60 px-3.5 py-3">
          <span className="font-jakarta text-xs font-bold text-zodiac">
            {paketDipilih ? 'Jumlah Paket' : 'Berat (kelipatan 0,5 kg)'}
          </span>
          {paketDipilih ? (
            <InputJumlah nilai={jumlahPaket} onUbah={setJumlahPaket} max={99} label="jumlah paket" />
          ) : (
            <InputJumlah
              nilai={beratBebas}
              onUbah={setBeratBebas}
              satuan="KG"
              kecil
              desimal
              langkah={0.5}
              max={500}
              label="berat kg"
            />
          )}
        </div>

        <div className="mt-3 flex items-baseline justify-between border-t border-zumthor pt-3">
          <span className="font-inter text-xs text-mako">
            Total ({fmtKg(kgFinal)} KG · {rupiah(hargaPerKgFinal)}/kg)
          </span>
          <span className="font-jakarta text-lg font-extrabold text-zodiac">{rupiah(totalFinal)}</span>
        </div>

        {galat && (
          <p role="alert" className="mt-3 rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-xs font-semibold text-thunderbird">
            {galat}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onTutup}
            className="rounded-xl bg-zumthor px-4 py-2.5 font-jakarta text-xs font-bold text-zodiac hover:bg-pelorous/15"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={menyimpan}
            className="rounded-xl bg-zodiac px-5 py-2.5 font-jakarta text-xs font-bold text-white hover:brightness-125 disabled:opacity-60"
          >
            {menyimpan ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function TabelKeranjang() {
  const { produk: semuaProduk, cariProduk } = useProduk()
  const {
    items,
    terpilih,
    itemsTerpilih,
    semuaTerpilih,
    togglePilih,
    togglePilihSemua,
    ubahKg,
    ubahItem,
    hapus,
    hapusTerpilih,
  } = useKeranjang()
  const [masalahStok, setMasalahStok] = useState(null)
  const [sedangEdit, setSedangEdit] = useState(null)

  async function ubah(item, n) {
    const lain = items.filter((i) => i.id !== item.id).map(({ slug, kg }) => ({ slug, kg }))
    const hasil = cekStok([...lain, { slug: item.slug, kg: n }], semuaProduk)
    if (!hasil.valid) {
      setMasalahStok(hasil.masalah)
      await ubahKg(item.id, kgMaksimal(item.slug, lain, semuaProduk))
      return
    }
    const res = await ubahKg(item.id, n)
    if (res && !res.ok && res.masalah) {
      setMasalahStok(res.masalah)
    }
  }

  return (
    <div className="rounded-2xl bg-white shadow-sm">
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zumthor px-5 py-3">
          <label className="flex cursor-pointer items-center gap-2.5 font-jakarta text-xs font-bold text-zodiac">
            <input
              type="checkbox"
              checked={semuaTerpilih}
              onChange={togglePilihSemua}
              className="h-4 w-4 rounded accent-zodiac"
            />
            <span>
              Pilih Semua ({itemsTerpilih.length}/{items.length} item)
            </span>
          </label>
          {itemsTerpilih.length > 0 && (
            <button
              type="button"
              onClick={() => window.confirm(`Hapus ${itemsTerpilih.length} item terpilih dari keranjang?`) && hapusTerpilih()}
              className="font-jakarta text-[11px] font-bold text-thunderbird hover:underline"
            >
              Hapus Terpilih
            </button>
          )}
        </div>
      )}

      <div
        className={`hidden gap-4 border-b border-zumthor px-5 py-2.5 font-jakarta text-[10px] font-bold text-mako md:grid ${kolom}`}
      >
        <span className="w-4" />
        <span>Item Produk Nila</span>
        <span className="text-center">Harga / KG</span>
        <span className="text-center">Jumlah Berat</span>
        <span className="text-right">Subtotal</span>
        <span className="w-16 text-right">Aksi</span>
      </div>

      {items.length === 0 && (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zumthor text-zodiac">
            <ShoppingBag size={22} />
          </span>
          <p className="mt-3 font-jakarta text-base font-extrabold text-zodiac">
            Keranjang Anda masih kosong
          </p>
          <p className="mt-1 max-w-xs font-inter text-xs text-mako">
            Pilih ikan nila segar atau varian marinasi siap masak langsung dari kolam bioflok kami.
          </p>
          <Link
            to="/produk"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zodiac px-5 py-2.5 font-jakarta text-xs font-bold text-white hover:brightness-125"
          >
            <ShoppingBag size={14} />
            Jelajahi Katalog Ikan
          </Link>
        </div>
      )}

      {items.map((item) => {
        const produk = cariProduk(item.slug)
        if (!produk) return null
        const dicentang = terpilih.has(item.id)
        const pre = isMarinasi(item.slug, semuaProduk)
        return (
          <div
            key={item.id}
            className={`border-b border-zumthor px-4 py-4 transition sm:px-5 ${
              dicentang ? 'bg-white' : 'bg-zumthor/25 opacity-75'
            }`}
          >
            {/* Layout mobile kompak 2 baris (nyaman satu tangan) */}
            <div className="space-y-3 md:hidden">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={dicentang}
                  onChange={() => togglePilih(item.id)}
                  aria-label={`Pilih ${produk.nama} untuk checkout`}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded accent-zodiac"
                />
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zumthor">
                  <img src={produk.image} alt={produk.nama} className="h-full w-full object-cover" />
                  {produk.kategori === 'fresh' && (
                    <span className="absolute bottom-0 left-0 rounded-tr bg-zodiac px-1.5 py-0.5 font-jakarta text-[8px] font-bold text-white">
                      Fresh
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-jakarta text-sm font-bold leading-snug text-zodiac">{produk.nama}</p>
                  <p className="mt-0.5 font-inter text-[11px] text-mako">{item.varian}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-jakarta text-xs font-semibold text-zodiac/80">
                      {rupiah(item.hargaPerKg)} / kg
                    </span>
                    {pre && (
                      <span className="inline-flex items-center gap-1 rounded bg-pelorous/15 px-1.5 py-0.5 font-jakarta text-[9px] font-bold text-pelorous">
                        <Clock size={9} />
                        PO {LAMA_PO_HARI} Hari
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pl-7">
                <div className="rounded-full bg-zumthor px-2 py-1">
                  <InputJumlah
                    nilai={item.kg}
                    onUbah={(n) => ubah(item, n)}
                    satuan="KG"
                    kecil
                    desimal
                    langkah={0.5}
                    max={500}
                    label={`berat ${produk.nama}`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <p className="font-jakarta text-sm font-extrabold text-zodiac">
                    {rupiah(item.hargaPerKg * item.kg)}
                  </p>
                  <button
                    type="button"
                    aria-label={`Ubah ${produk.nama}`}
                    onClick={() => setSedangEdit(item)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-zumthor text-zodiac hover:bg-pelorous/20"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Hapus dari keranjang"
                    onClick={() => hapus(item.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-thunderbird/10 text-thunderbird hover:bg-thunderbird/20"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Layout desktop 6 kolom sejajar */}
            <div className={`hidden items-center gap-4 md:grid ${kolom}`}>
              <input
                type="checkbox"
                checked={dicentang}
                onChange={() => togglePilih(item.id)}
                aria-label={`Pilih ${produk.nama} untuk checkout`}
                className="h-4 w-4 cursor-pointer rounded accent-zodiac"
              />

              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                  <img src={produk.image} alt={produk.nama} className="h-full w-full object-cover" />
                  {produk.kategori === 'fresh' && (
                    <span className="absolute bottom-0 left-0 rounded-tr bg-zodiac px-1.5 py-0.5 font-jakarta text-[8px] font-bold text-white">
                      Fresh
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-jakarta text-sm font-bold text-zodiac">{produk.nama}</p>
                  <p className="font-inter text-[10px] text-mako">Varian: {item.varian}</p>
                  {pre && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded bg-pelorous/15 px-1.5 py-0.5 font-jakarta text-[9px] font-bold text-pelorous">
                      <Clock size={10} />
                      Pre-Order {LAMA_PO_HARI} Hari
                    </span>
                  )}
                </div>
              </div>

              <p className="text-center font-jakarta text-xs font-bold text-zodiac">
                {rupiah(item.hargaPerKg)}
                <span className="block font-inter text-[9px] font-normal text-mako">per KG</span>
              </p>

              <div className="mx-auto w-fit rounded-full bg-zumthor px-2 py-1">
                <InputJumlah
                  nilai={item.kg}
                  onUbah={(n) => ubah(item, n)}
                  satuan="KG"
                  kecil
                  desimal
                  langkah={0.5}
                  max={500}
                  label={`berat ${produk.nama}`}
                />
              </div>

              <p className="text-right font-jakarta text-sm font-extrabold text-zodiac">
                {rupiah(item.hargaPerKg * item.kg)}
              </p>

              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  aria-label={`Ubah ${produk.nama}`}
                  title="Ubah paket atau berat"
                  onClick={() => setSedangEdit(item)}
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-zumthor text-zodiac hover:bg-pelorous/20"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Hapus dari keranjang"
                  title="Hapus item"
                  onClick={() => hapus(item.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-thunderbird/10 text-thunderbird hover:bg-thunderbird/20"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        )
      })}

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <Link
          to="/produk"
          className="flex items-center gap-1.5 font-jakarta text-[11px] font-bold text-pelorous hover:underline"
        >
          <ArrowLeft size={13} />
          Tambah Varian Nila Lain
        </Link>
        <span className="flex items-center gap-1.5 font-inter text-[10px] font-medium text-mako">
          <ShieldCheck size={13} className="text-chateau" />
          Bobot Ditimbang Tepat Sebelum Dikirim
        </span>
      </div>

      {sedangEdit && (
        <ModalEditItem
          item={sedangEdit}
          produk={cariProduk(sedangEdit.slug)}
          itemsLain={items
            .filter((i) => i.id !== sedangEdit.id)
            .map(({ slug, kg }) => ({ slug, kg }))}
          semuaProduk={semuaProduk}
          onSimpan={(data) => ubahItem(sedangEdit.id, data)}
          onTutup={() => setSedangEdit(null)}
        />
      )}

      {masalahStok && <PopupStok masalah={masalahStok} onTutup={() => setMasalahStok(null)} />}
    </div>
  )
}
