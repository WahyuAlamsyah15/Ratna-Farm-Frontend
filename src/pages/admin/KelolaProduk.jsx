import { useState } from 'react'
import { Plus, Pencil, Trash2, Link2, X } from 'lucide-react'
import { useAdmin } from '../../context/AdminContext'
import { fotoProduk, STOK_MENIPIS_KG } from '../../data/adminData'
import { rupiah } from '../../utils/format'
import {
  JudulHalaman, Kartu, Lencana, Tombol, Isian, Modal, Kosong, WadahTabel, inputAdmin, th, td,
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
  function simpan() {
    const angka = Number(isi)
    if (Number.isNaN(angka) || angka < 0) return setIsi(String(nilai))
    if (angka !== nilai) onSimpan(angka)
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

function FormProduk({ awal, produkSegar, onSimpan, onTutup }) {
  const [f, setF] = useState({ ...awal, paket_harga: awal.paket_harga ?? [] })
  const [galat, setGalat] = useState('')
  const marinasi = f.varian === 'MARINASI'

  const ubah = (e) => setF({ ...f, [e.target.name]: e.target.value })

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

  function kirim(e) {
    e.preventDefault()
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
    onSimpan({ ...f, nama: f.nama.trim() })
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
          <div className="mt-3 space-y-2">
            {f.paket_harga.map((pk, idx) => (
              <div key={idx} className="grid grid-cols-[110px_90px_minmax(0,1fr)_auto] items-center gap-2">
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
                  placeholder="Berat kg"
                  className={inputAdmin}
                />
                <input
                  type="number"
                  min="1"
                  value={pk.harga_paket}
                  onChange={(e) => ubahPaket(idx, 'harga_paket', e.target.value)}
                  placeholder="Harga paket (Rp)"
                  className={inputAdmin}
                />
                <button
                  type="button"
                  onClick={() => hapusPaket(idx)}
                  aria-label="Hapus paket"
                  className="rounded-md p-1.5 text-thunderbird hover:bg-thunderbird/10"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Isian label="URL Foto" bantuan="Kosongkan untuk memakai foto bawaan katalog.">
        <input name="foto_url" value={f.foto_url} onChange={ubah} className={inputAdmin} placeholder="https://..." />
      </Isian>
      <Isian label="Deskripsi">
        <textarea name="deskripsi" value={f.deskripsi} onChange={ubah} rows={3} className={inputAdmin} />
      </Isian>

      <div className="flex justify-end gap-2 pt-2">
        <Tombol varian="garis" onClick={onTutup}>Batal</Tombol>
        <Tombol type="submit">Simpan Produk</Tombol>
      </div>
    </form>
  )
}

export default function KelolaProduk() {
  const { produk, stokTersedia, simpanProduk, hapusProduk, ubahStatusProduk, ubahStok } = useAdmin()
  const [form, setForm] = useState(null)
  const [pesan, setPesan] = useState('')

  const produkSegar = produk.filter((p) => p.varian === 'SEGAR')

  async function hapus(p) {
    if (!window.confirm(`Hapus produk "${p.nama}"?`)) return
    const hasil = await hapusProduk(p.id_produk)
    setPesan(hasil.pesan || '')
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

      {pesan && <p role="alert" className="mb-4 rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-medium text-thunderbird">{pesan}</p>}

      <Kartu>
        {produk.length === 0 ? (
          <Kosong teks="Belum ada produk." />
        ) : (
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
              {produk.map((p) => {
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
                          <StokInput nilai={p.stok_kg ?? 0} onSimpan={(kg) => ubahStok(p.id_produk, kg)} />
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
                        onClick={() => ubahStatusProduk(p.id_produk, p.status === 'AKTIF' ? 'HABIS' : 'AKTIF')}
                        aria-label={`Ubah status ${p.nama}`}
                        title="Klik untuk mengubah status"
                      >
                        <Lencana tone={p.status === 'AKTIF' ? 'hijau' : 'merah'}>{p.status === 'AKTIF' ? 'Aktif' : 'Habis'}</Lencana>
                      </button>
                    </td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1.5">
                        <Tombol varian="pelan" aria-label={`Ubah ${p.nama}`} onClick={() => setForm({ ...p, stok_kg: p.stok_kg ?? '' })}>
                          <Pencil size={13} />
                        </Tombol>
                        <Tombol varian="pelan" className="!text-thunderbird" aria-label={`Hapus ${p.nama}`} onClick={() => hapus(p)}>
                          <Trash2 size={13} />
                        </Tombol>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </WadahTabel>
        )}
      </Kartu>

      {form && (
        <Modal judul={form.id_produk ? 'Ubah Produk' : 'Tambah Produk'} onTutup={() => setForm(null)}>
          <FormProduk
            awal={form}
            produkSegar={produkSegar.filter((p) => p.id_produk !== form.id_produk)}
            onSimpan={async (data) => {
              const hasil = await simpanProduk(data)
              if (hasil && !hasil.ok) {
                setPesan(hasil.pesan)
                return
              }
              setForm(null)
              setPesan('')
            }}
            onTutup={() => setForm(null)}
          />
        </Modal>
      )}
    </>
  )
}
