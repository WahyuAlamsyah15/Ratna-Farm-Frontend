import { useRef, useState } from 'react'
import { Plus, Pencil, Trash2, Link2, X, Upload, Image as ImageIcon, Archive, RotateCcw } from 'lucide-react'
import { useAdmin } from '../../context/AdminContext'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { fotoProduk, STOK_MENIPIS_KG } from '../../data/adminData'
import { pakaiApi, resolveFotoUrl, uploadFotoProdukAdminApi } from '../../utils/api'
import { formatUkuran, kompresGambarJikaPerlu } from '../../utils/kompresGambar'
import { rupiah } from '../../utils/format'
import {
  JudulHalaman, Kartu, Lencana, Tombol, Isian, Modal, DialogKonfirmasi, Kosong, WadahTabel, inputAdmin, th, td,
} from '../../components/Admin/ui'

const KOSONG = {
  nama: '', kategori: 'fresh', varian: 'SEGAR', harga_per_kg: '', foto_url: '', deskripsi: '',
  status: 'AKTIF', stok_kg: '', lama_po_hari: 1, id_produk_sumber: '', paket_harga: [],
}

function StokInput({ nilai, onSimpan }) {
  const [isi, setIsi] = useState(String(nilai))
  const [asal, setAsal] = useState(nilai)
  if (asal !== nilai) {
    setAsal(nilai)
    setIsi(String(nilai))
  }
  async function simpan() {
    const angka = Number(isi)
    if (Number.isNaN(angka) || angka < 0) return setIsi(String(nilai))
    if (angka !== nilai) {
      const res = await onSimpan(angka)
      if (res && !res.ok) setIsi(String(nilai))
    }
  }
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        min="0"
        step="0.5"
        value={isi}
        onChange={(e) => setIsi(e.target.value)}
        onBlur={simpan}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        aria-label="Stok (kg)"
        className={`${inputAdmin} w-24`}
      />
      <span className="font-inter text-[11px] text-mako">kg</span>
    </div>
  )
}

function FormProduk({ awal, produkSegar, adminToken, onSimpan, onTutup }) {
  const [f, setF] = useState({ ...awal, paket_harga: awal.paket_harga ?? [] })
  const [galat, setGalat] = useState('')
  const [mengunggah, setMengunggah] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [infoUpload, setInfoUpload] = useState('')
  const [tampilUrl, setTampilUrl] = useState(false)
  const fileRef = useRef(null)
  const marinasi = f.varian === 'MARINASI'

  const ubah = (e) => setF({ ...f, [e.target.name]: e.target.value })

  async function pilihFoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!pakaiApi) {
      setGalat('Server backend belum terkonfigurasi untuk upload foto.')
      return
    }
    setGalat('')
    setInfoUpload('')
    setMengunggah(true)
    try {
      const hasilKompres = await kompresGambarJikaPerlu(file)
      const uploaded = await uploadFotoProdukAdminApi(adminToken, hasilKompres.blob)
      setF((lama) => ({ ...lama, foto_url: uploaded.foto_url }))
      setInfoUpload(
        hasilKompres.dikompres
          ? `Foto otomatis dikompres (${formatUkuran(hasilKompres.ukuranAwal)} → ${formatUkuran(hasilKompres.ukuranAkhir)}) & berhasil diunggah.`
          : `Foto berhasil diunggah (${formatUkuran(hasilKompres.ukuranAkhir)}).`
      )
    } catch (err) {
      setGalat(err.message || 'Gagal mengunggah foto produk.')
    } finally {
      setMengunggah(false)
    }
  }

  function tambahPaket() {
    setF({
      ...f,
      paket_harga: [...f.paket_harga, { jenis: 'GROSIR', berat_kg: '', harga_paket: '' }],
    })
  }

  function ubahPaket(idx, key, val) {
    setF({
      ...f,
      paket_harga: f.paket_harga.map((pk, i) => (i === idx ? { ...pk, [key]: val } : pk)),
    })
  }

  function hapusPaket(idx) {
    setF({ ...f, paket_harga: f.paket_harga.filter((_, i) => i !== idx) })
  }

  async function kirim(e) {
    e.preventDefault()
    if (menyimpan || mengunggah) return
    setGalat('')
    if (f.nama.trim().length < 3) return setGalat('Nama produk minimal 3 karakter.')
    if (!(Number(f.harga_per_kg) > 0)) return setGalat('Harga per kg harus lebih dari 0.')
    if (marinasi && !f.id_produk_sumber) return setGalat('Pilih produk segar sebagai sumber stok marinasi.')
    const beratSet = new Set()
    for (const pk of f.paket_harga) {
      if (!(Number(pk.berat_kg) >= 1) || !(Number(pk.harga_paket) > 0)) {
        return setGalat('Setiap paket harga wajib punya berat >= 1 kg dan harga > 0.')
      }
      const key = Number(pk.berat_kg).toFixed(2)
      if (beratSet.has(key)) return setGalat(`Berat paket ${pk.berat_kg} kg tidak boleh duplikat.`)
      beratSet.add(key)
    }
    setMenyimpan(true)
    try {
      const hasil = await onSimpan({ ...f, nama: f.nama.trim() })
      if (hasil && !hasil.ok) setGalat(hasil.pesan || 'Gagal menyimpan produk.')
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <form onSubmit={kirim} className="space-y-4">
      {galat && <p role="alert" className="rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-xs font-medium text-thunderbird">{galat}</p>}

      <Isian label="Nama Produk">
        <input name="nama" value={f.nama} onChange={ubah} className={inputAdmin} placeholder="Contoh: Ikan Nila Merah Fresh" required />
      </Isian>

      <div className="grid gap-4 sm:grid-cols-2">
        <Isian label="Varian">
          <select name="varian" value={f.varian} onChange={ubah} className={inputAdmin}>
            <option value="SEGAR">Segar</option>
            <option value="MARINASI">Marinasi (Pre-Order)</option>
          </select>
        </Isian>
        <Isian label="Kategori">
          <select name="kategori" value={f.kategori} onChange={ubah} className={inputAdmin}>
            <option value="fresh">Fresh</option>
            <option value="marinasi">Marinasi</option>
            <option value="lainnya">Lainnya</option>
          </select>
        </Isian>
        <Isian label="Harga per kg (Rp)">
          <input type="number" min="0" name="harga_per_kg" value={f.harga_per_kg} onChange={ubah} className={inputAdmin} required />
        </Isian>
        <Isian label="Status">
          <select name="status" value={f.status} onChange={ubah} className={inputAdmin}>
            <option value="AKTIF">Aktif</option>
            <option value="HABIS">Habis</option>
          </select>
        </Isian>
      </div>

      {marinasi ? (
        <div className="grid gap-4 rounded-xl bg-pelorous/10 p-4 sm:grid-cols-2">
          <Isian label="Sumber stok (produk segar)" bantuan="Varian marinasi tidak punya stok sendiri.">
            <select name="id_produk_sumber" value={f.id_produk_sumber ?? ''} onChange={ubah} className={inputAdmin}>
              <option value="">Pilih produk segar</option>
              {produkSegar.map((p) => <option key={p.id_produk} value={p.id_produk}>{p.nama}</option>)}
            </select>
          </Isian>
          <Isian label="Lama Pre-Order (hari)" bantuan="Dihitung sejak pembayaran lunas.">
            <input type="number" min="1" name="lama_po_hari" value={f.lama_po_hari} onChange={ubah} className={inputAdmin} />
          </Isian>
        </div>
      ) : (
        <Isian label="Stok (kg)">
          <input type="number" min="0" step="0.5" name="stok_kg" value={f.stok_kg ?? ''} onChange={ubah} className={inputAdmin} />
        </Isian>
      )}

      {/* Pengelolaan Paket Harga (Eceran / Grosir) sesuai tabel paket_harga */}
      <div className="rounded-xl border border-zumthor p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-jakarta text-xs font-bold text-zodiac">Paket Harga (Opsional)</span>
          <button
            type="button"
            onClick={tambahPaket}
            className="inline-flex items-center gap-1 rounded-md bg-zumthor px-2.5 py-1 font-jakarta text-[11px] font-bold text-zodiac hover:bg-pelorous/20"
          >
            <Plus size={12} /> Tambah Paket
          </button>
        </div>
        {f.paket_harga.length > 0 && (
          <div className="mt-3 space-y-2.5">
            {f.paket_harga.map((pk, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 items-center gap-2 rounded-lg bg-zumthor/40 p-2 sm:grid-cols-[110px_90px_minmax(0,1fr)_auto] sm:bg-transparent sm:p-0"
              >
                <select
                  value={pk.jenis}
                  onChange={(e) => ubahPaket(idx, 'jenis', e.target.value)}
                  className={inputAdmin}
                  aria-label="Jenis paket"
                >
                  <option value="ECERAN">Eceran</option>
                  <option value="GROSIR">Grosir</option>
                </select>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={pk.berat_kg}
                  onChange={(e) => ubahPaket(idx, 'berat_kg', e.target.value)}
                  placeholder="Berat (kg)"
                  className={inputAdmin}
                />
                <div className="col-span-2 flex items-center gap-2 sm:contents">
                  <input
                    type="number"
                    min="1"
                    value={pk.harga_paket}
                    onChange={(e) => ubahPaket(idx, 'harga_paket', e.target.value)}
                    placeholder="Harga paket (Rp)"
                    className={`${inputAdmin} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => hapusPaket(idx)}
                    aria-label="Hapus paket"
                    className="shrink-0 rounded-md p-2 text-thunderbird hover:bg-thunderbird/10"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-zumthor p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-jakarta text-xs font-bold text-zodiac">Foto Produk</span>
          <button
            type="button"
            onClick={() => setTampilUrl((v) => !v)}
            className="cursor-pointer font-inter text-[11px] font-semibold text-pelorous hover:underline"
          >
            {tampilUrl ? 'Sembunyikan URL' : 'Atau pakai URL'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zumthor bg-zumthor/50">
            {f.foto_url ? (
              <img
                src={resolveFotoUrl(f.foto_url)}
                alt="Preview produk"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon size={24} className="text-mako/40" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              onChange={pilihFoto}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={mengunggah}
                onClick={() => fileRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zodiac px-3 py-2 font-jakarta text-xs font-bold text-white transition hover:brightness-125 disabled:cursor-wait disabled:opacity-60"
              >
                <Upload size={13} />
                {mengunggah ? 'Mengompres & mengunggah...' : f.foto_url ? 'Ganti Foto' : 'Pilih Foto dari Perangkat'}
              </button>
              {f.foto_url && !mengunggah && (
                <button
                  type="button"
                  onClick={() => {
                    setF((lama) => ({ ...lama, foto_url: '' }))
                    setInfoUpload('')
                  }}
                  className="cursor-pointer rounded-lg px-2.5 py-2 font-jakarta text-xs font-semibold text-thunderbird hover:bg-thunderbird/10"
                >
                  Hapus Foto
                </button>
              )}
            </div>
            <p className="font-inter text-[11px] text-mako">
              JPG, PNG, atau WebP. Foto di atas 3 MB otomatis dikompres sebelum diunggah.
            </p>
            {infoUpload && (
              <p className="font-inter text-[11px] font-semibold text-chateau">{infoUpload}</p>
            )}
          </div>
        </div>

        {tampilUrl && (
          <div className="mt-3 border-t border-zumthor pt-3">
            <Isian label="URL Foto Manual" bantuan="Kosongkan untuk memakai foto bawaan katalog.">
              <input name="foto_url" value={f.foto_url} onChange={ubah} className={inputAdmin} placeholder="https://..." />
            </Isian>
          </div>
        )}
      </div>

      <Isian label="Deskripsi">
        <textarea name="deskripsi" value={f.deskripsi} onChange={ubah} rows={3} className={inputAdmin} />
      </Isian>

      <div className="flex justify-end gap-2 pt-2">
        <Tombol varian="garis" disabled={menyimpan} onClick={onTutup}>Batal</Tombol>
        <Tombol type="submit" disabled={mengunggah || menyimpan}>
          {menyimpan ? 'Menyimpan...' : mengunggah ? 'Menunggu upload...' : 'Simpan Produk'}
        </Tombol>
      </div>
    </form>
  )
}

export default function KelolaProduk() {
  const { produk, stokTersedia, simpanProduk, hapusProduk, ubahStatusProduk, ubahStok } = useAdmin()
  const { token: adminToken } = useAdminAuth()
  const [tab, setTab] = useState('katalog')
  const [form, setForm] = useState(null)
  const [pesan, setPesan] = useState(null)
  const [targetHapus, setTargetHapus] = useState(null)
  const [menghapus, setMenghapus] = useState(false)

  const produkKatalog = produk.filter((p) => p.status !== 'DIARSIPKAN')
  const produkArsip = produk.filter((p) => p.status === 'DIARSIPKAN')
  const produkSegar = produkKatalog.filter((p) => p.varian === 'SEGAR')

  function tampilPesan(teks, nada = 'galat') {
    setPesan(teks ? { teks, nada } : null)
  }

  async function arsipkan(p) {
    const res = await ubahStatusProduk(p.id_produk, 'DIARSIPKAN')
    if (res && !res.ok) tampilPesan(res.pesan, 'galat')
    else tampilPesan(`"${p.nama}" dipindahkan ke Arsip.`, 'info')
  }

  async function pulihkan(p) {
    const res = await ubahStatusProduk(p.id_produk, 'AKTIF')
    if (res && !res.ok) tampilPesan(res.pesan, 'galat')
    else tampilPesan(`"${p.nama}" dipulihkan ke Katalog.`, 'info')
  }

  async function konfirmasiHapus() {
    if (!targetHapus || menghapus) return
    setMenghapus(true)
    const hasil = await hapusProduk(targetHapus.id_produk)
    setMenghapus(false)
    setTargetHapus(null)
    if (hasil?.pesan) tampilPesan(hasil.pesan, hasil.ok ? 'info' : 'galat')
    else tampilPesan('')
  }

  return (
    <>
      <JudulHalaman
        judul="Produk & Stok"
        deskripsi="Atur stok ikan segar, paket harga eceran/grosir, dan status produk. Stok varian marinasi otomatis mengikuti stok ikan segar sumbernya."
        aksi={
          <Tombol onClick={() => setForm({ ...KOSONG })}>
            <Plus size={14} /> Tambah Produk
          </Tombol>
        }
      />

      {pesan && (
        <p
          role="alert"
          className={`mb-4 rounded-xl px-4 py-3 font-inter text-xs font-medium ${
            pesan.nada === 'info'
              ? 'bg-pelorous/10 text-pelorous'
              : 'bg-thunderbird/10 text-thunderbird'
          }`}
        >
          {pesan.teks}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-zumthor"
          role="tablist"
          aria-label="Tampilan produk"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'katalog'}
            onClick={() => setTab('katalog')}
            className={`cursor-pointer rounded-lg px-4 py-1.5 font-jakarta text-xs font-bold transition ${
              tab === 'katalog' ? 'bg-zodiac text-white' : 'text-zodiac hover:bg-zumthor'
            }`}
          >
            Katalog ({produkKatalog.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'arsip'}
            onClick={() => setTab('arsip')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 font-jakarta text-xs font-bold transition ${
              tab === 'arsip' ? 'bg-zodiac text-white' : 'text-zodiac hover:bg-zumthor'
            }`}
          >
            <Archive size={13} />
            Arsip ({produkArsip.length})
          </button>
        </div>
      </div>

      <Kartu>
        {tab === 'arsip' ? (
          produkArsip.length === 0 ? (
            <Kosong teks="Belum ada produk yang diarsipkan." />
          ) : (
            <>
              <p className="mb-4 font-inter text-xs text-mako">
                Produk di arsip disembunyikan dari katalog publik dan peringatan stok, namun riwayat pesanan lama tetap aman.
              </p>

              <ul className="divide-y divide-zumthor md:hidden">
                {produkArsip.map((p) => {
                  const marinasi = p.varian === 'MARINASI'
                  return (
                    <li key={p.id_produk} className="space-y-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-3">
                        <img src={fotoProduk(p)} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-zumthor object-cover opacity-75 grayscale" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-jakarta text-sm font-bold text-zodiac">{p.nama}</p>
                            <Lencana tone="abu">Diarsipkan</Lencana>
                          </div>
                          <p className="mt-0.5 font-jakarta text-xs font-extrabold text-zodiac">
                            {rupiah(p.harga_per_kg)} <span className="font-inter font-normal text-mako">/ kg</span>
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <Lencana tone={marinasi ? 'toska' : 'biru'}>
                              {marinasi ? `Marinasi · PO ${p.lama_po_hari} hari` : 'Segar'}
                            </Lencana>
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <Tombol varian="garis" onClick={() => pulihkan(p)}>
                          <RotateCcw size={13} /> Pulihkan
                        </Tombol>
                        <Tombol varian="garis" className="!text-thunderbird" aria-label={`Hapus ${p.nama}`} onClick={() => setTargetHapus(p)}>
                          <Trash2 size={13} />
                        </Tombol>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="hidden md:block">
                <WadahTabel>
                  <thead>
                    <tr className="border-b border-zumthor">
                      <th className={th}>Produk</th>
                      <th className={th}>Harga / kg</th>
                      <th className={th}>Status</th>
                      <th className={`${th} text-right`}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {produkArsip.map((p) => {
                      const marinasi = p.varian === 'MARINASI'
                      return (
                        <tr key={p.id_produk} className="border-b border-zumthor/60 last:border-0">
                          <td className={td}>
                            <div className="flex items-center gap-3">
                              <img src={fotoProduk(p)} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-zumthor object-cover opacity-75 grayscale" />
                              <div className="min-w-0">
                                <p className="font-jakarta text-xs font-bold text-zodiac">{p.nama}</p>
                                <div className="mt-1 flex flex-wrap gap-1.5">
                                  <Lencana tone={marinasi ? 'toska' : 'biru'}>
                                    {marinasi ? `Marinasi · PO ${p.lama_po_hari} hari` : 'Segar'}
                                  </Lencana>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className={`${td} font-bold`}>{rupiah(p.harga_per_kg)}</td>
                          <td className={td}><Lencana tone="abu">Diarsipkan</Lencana></td>
                          <td className={`${td} text-right`}>
                            <div className="flex justify-end gap-1.5">
                              <Tombol varian="pelan" onClick={() => pulihkan(p)}>
                                <RotateCcw size={13} /> Pulihkan
                              </Tombol>
                              <Tombol varian="pelan" className="!text-thunderbird" aria-label={`Hapus ${p.nama}`} onClick={() => setTargetHapus(p)}>
                                <Trash2 size={13} />
                              </Tombol>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </WadahTabel>
              </div>
            </>
          )
        ) : produkKatalog.length === 0 ? (
          <Kosong teks="Belum ada produk di katalog." />
        ) : (
          <>
            <ul className="divide-y divide-zumthor md:hidden">
              {produkKatalog.map((p) => {
                const marinasi = p.varian === 'MARINASI'
                const sumber = produk.find((x) => x.id_produk === p.id_produk_sumber)
                const stok = stokTersedia(p)
                const jumlahPaket = (p.paket_harga || []).length
                return (
                  <li key={p.id_produk} className="space-y-3 py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      <img src={fotoProduk(p)} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-zumthor object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-jakarta text-sm font-bold text-zodiac">{p.nama}</p>
                          <button
                            onClick={async () => {
                              const res = await ubahStatusProduk(
                                p.id_produk,
                                p.status === 'AKTIF' ? 'HABIS' : 'AKTIF',
                              )
                              tampilPesan(res && !res.ok ? res.pesan : '')
                            }}
                            aria-label={`Ubah status ${p.nama}`}
                          >
                            <Lencana tone={p.status === 'AKTIF' ? 'hijau' : 'merah'}>
                              {p.status === 'AKTIF' ? 'Aktif' : 'Habis'}
                            </Lencana>
                          </button>
                        </div>
                        <p className="mt-0.5 font-jakarta text-xs font-extrabold text-zodiac">
                          {rupiah(p.harga_per_kg)} <span className="font-inter font-normal text-mako">/ kg</span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Lencana tone={marinasi ? 'toska' : 'biru'}>
                            {marinasi ? `Marinasi · PO ${p.lama_po_hari} hari` : 'Segar'}
                          </Lencana>
                          {jumlahPaket > 0 && <Lencana tone="abu">{jumlahPaket} paket</Lencana>}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zumthor/50 px-3 py-2.5">
                      {marinasi ? (
                        <p className="flex items-start gap-1.5 font-inter text-xs text-mako">
                          <Link2 size={14} className="mt-0.5 shrink-0 text-pelorous" />
                          <span>Ikut stok {sumber?.nama ?? '(sumber dihapus)'} · <b className="text-zodiac">{stok} kg</b></span>
                        </p>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <StokInput
                            nilai={p.stok_kg ?? 0}
                            onSimpan={async (kg) => {
                              const res = await ubahStok(p.id_produk, kg)
                              tampilPesan(res && !res.ok ? res.pesan : '')
                              return res
                            }}
                          />
                          {stok <= STOK_MENIPIS_KG && (
                            <span className={`font-jakarta text-[10px] font-bold ${stok === 0 ? 'text-thunderbird' : 'text-amber-600'}`}>
                              {stok === 0 ? 'Stok habis' : 'Stok menipis'}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="ml-auto flex gap-1.5">
                        <Tombol varian="garis" aria-label={`Ubah ${p.nama}`} onClick={() => setForm({ ...p, stok_kg: p.stok_kg ?? '' })}>
                          <Pencil size={13} /> Ubah
                        </Tombol>
                        <Tombol varian="garis" aria-label={`Arsipkan ${p.nama}`} title="Pindahkan ke Arsip" onClick={() => arsipkan(p)}>
                          <Archive size={13} />
                        </Tombol>
                        <Tombol varian="garis" className="!text-thunderbird" aria-label={`Hapus ${p.nama}`} onClick={() => setTargetHapus(p)}>
                          <Trash2 size={13} />
                        </Tombol>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="hidden md:block">
              <WadahTabel>
                <thead>
                  <tr className="border-b border-zumthor">
                    <th className={th}>Produk</th>
                    <th className={th}>Harga / kg</th>
                    <th className={th}>Stok</th>
                    <th className={th}>Status</th>
                    <th className={`${th} text-right`}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {produkKatalog.map((p) => {
                    const marinasi = p.varian === 'MARINASI'
                    const sumber = produk.find((x) => x.id_produk === p.id_produk_sumber)
                    const stok = stokTersedia(p)
                    const jumlahPaket = (p.paket_harga || []).length
                    return (
                      <tr key={p.id_produk} className="border-b border-zumthor/60 last:border-0">
                        <td className={td}>
                          <div className="flex items-center gap-3">
                            <img src={fotoProduk(p)} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-zumthor object-cover" />
                            <div className="min-w-0">
                              <p className="font-jakarta text-xs font-bold text-zodiac">{p.nama}</p>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                <Lencana tone={marinasi ? 'toska' : 'biru'}>
                                  {marinasi ? `Marinasi · PO ${p.lama_po_hari} hari` : 'Segar'}
                                </Lencana>
                                {jumlahPaket > 0 && (
                                  <Lencana tone="abu">{jumlahPaket} paket</Lencana>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className={`${td} font-bold`}>{rupiah(p.harga_per_kg)}</td>
                        <td className={td}>
                          {marinasi ? (
                            <p className="flex items-start gap-1.5 text-[11px] text-mako">
                              <Link2 size={13} className="mt-0.5 shrink-0 text-pelorous" />
                              <span>Ikut stok {sumber?.nama ?? '(sumber dihapus)'}<br /><b className="text-zodiac">{stok} kg</b></span>
                            </p>
                          ) : (
                            <div>
                              <StokInput
                                nilai={p.stok_kg ?? 0}
                                onSimpan={async (kg) => {
                                  const res = await ubahStok(p.id_produk, kg)
                                  tampilPesan(res && !res.ok ? res.pesan : '')
                                  return res
                                }}
                              />
                              {stok <= STOK_MENIPIS_KG && (
                                <p className={`mt-1 text-[10px] font-bold ${stok === 0 ? 'text-thunderbird' : 'text-amber-600'}`}>
                                  {stok === 0 ? 'Stok habis' : 'Stok menipis'}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className={td}>
                          <button
                            onClick={async () => {
                              const res = await ubahStatusProduk(
                                p.id_produk,
                                p.status === 'AKTIF' ? 'HABIS' : 'AKTIF',
                              )
                              tampilPesan(res && !res.ok ? res.pesan : '')
                            }}
                            aria-label={`Ubah status ${p.nama}`}
                            title="Klik untuk mengubah status"
                          >
                            <Lencana tone={p.status === 'AKTIF' ? 'hijau' : 'merah'}>{p.status === 'AKTIF' ? 'Aktif' : 'Habis'}</Lencana>
                          </button>
                        </td>
                        <td className={`${td} text-right`}>
                          <div className="flex justify-end gap-1.5">
                            <Tombol varian="pelan" aria-label={`Ubah ${p.nama}`} title="Ubah produk" onClick={() => setForm({ ...p, stok_kg: p.stok_kg ?? '' })}>
                              <Pencil size={13} />
                            </Tombol>
                            <Tombol varian="pelan" aria-label={`Arsipkan ${p.nama}`} title="Pindahkan ke Arsip" onClick={() => arsipkan(p)}>
                              <Archive size={13} />
                            </Tombol>
                            <Tombol varian="pelan" className="!text-thunderbird" aria-label={`Hapus ${p.nama}`} title="Hapus produk" onClick={() => setTargetHapus(p)}>
                              <Trash2 size={13} />
                            </Tombol>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </WadahTabel>
            </div>
          </>
        )}
      </Kartu>

      {form && (
        <Modal judul={form.id_produk ? 'Ubah Produk' : 'Tambah Produk'} onTutup={() => setForm(null)}>
          <FormProduk
            awal={form}
            produkSegar={produkSegar.filter((p) => p.id_produk !== form.id_produk)}
            adminToken={adminToken}
            onSimpan={async (data) => {
              const hasil = await simpanProduk(data)
              if (hasil && !hasil.ok) return hasil
              setForm(null)
              tampilPesan('')
              return hasil
            }}
            onTutup={() => setForm(null)}
          />
        </Modal>
      )}
      {targetHapus && (
        <DialogKonfirmasi
          judul="Hapus Produk?"
          deskripsi="Produk tanpa riwayat pesanan akan dihapus permanen. Jika sudah pernah dipesan, produk otomatis dipindahkan ke tab Arsip (hilang dari katalog, tapi riwayat pesanan tetap aman)."
          detail={[
            ['Produk', targetHapus.nama],
            ['Harga / kg', rupiah(targetHapus.harga_per_kg)],
            ['Varian', targetHapus.varian === 'MARINASI' ? 'Marinasi (Pre-Order)' : 'Segar'],
          ]}
          nada="bahaya"
          labelKonfirmasi="Ya, Hapus Produk"
          memproses={menghapus}
          onKonfirmasi={konfirmasiHapus}
          onTutup={() => setTargetHapus(null)}
        />
      )}
    </>
  )
}
