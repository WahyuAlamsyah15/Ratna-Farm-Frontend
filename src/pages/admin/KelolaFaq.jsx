import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useAdmin } from '../../context/AdminContext'
import { JudulHalaman, Kartu, Lencana, Tombol, Isian, Modal, DialogKonfirmasi, Kosong, inputAdmin } from '../../components/Admin/ui'

const KOSONG = { pertanyaan: '', kata_kunci: '', jawaban: '', aktif: true }

export default function KelolaFaq() {
  const { faq, simpanFaq, hapusFaq, ubahAktifFaq } = useAdmin()
  const [form, setForm] = useState(null)
  const [galat, setGalat] = useState('')
  const [galatModal, setGalatModal] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const [targetHapus, setTargetHapus] = useState(null)
  const [menghapus, setMenghapus] = useState(false)

  function bukaForm(data) {
    setGalatModal('')
    setForm(data)
  }

  async function toggleAktif(id) {
    setGalat('')
    const res = await ubahAktifFaq(id)
    if (res && !res.ok) setGalat(res.pesan || 'Gagal mengubah status FAQ.')
  }

  async function konfirmasiHapus() {
    if (!targetHapus || menghapus) return
    setMenghapus(true)
    setGalat('')
    const res = await hapusFaq(targetHapus.id_faq)
    setMenghapus(false)
    setTargetHapus(null)
    if (res && !res.ok) setGalat(res.pesan || 'Gagal menghapus FAQ.')
  }

  async function kirim(e) {
    e.preventDefault()
    if (menyimpan) return
    setGalatModal('')
    setMenyimpan(true)
    try {
      await simpanFaq({
        ...form,
        pertanyaan: form.pertanyaan.trim(),
        jawaban: form.jawaban.trim(),
        kata_kunci: form.kata_kunci.trim(),
      })
      setForm(null)
    } catch (err) {
      setGalatModal(err.message || 'Gagal menyimpan FAQ.')
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <>
      <JudulHalaman
        judul="FAQ Chatbot"
        deskripsi="Jawaban yang dipakai chatbot kemitraan (website dan WhatsApp). Kata kunci membantu chatbot menemukan jawaban yang tepat."
        aksi={<Tombol onClick={() => bukaForm({ ...KOSONG })}><Plus size={14} /> Tambah FAQ</Tombol>}
      />

      {galat && <p role="alert" className="mb-4 rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-medium text-thunderbird">{galat}</p>}

      {faq.length === 0 ? (
        <Kartu><Kosong teks="Belum ada FAQ." /></Kartu>
      ) : (
        <ul className="space-y-4">
          {faq.map((f) => (
            <li key={f.id_faq}>
              <Kartu>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="font-jakarta text-sm font-extrabold text-zodiac">{f.pertanyaan}</p>
                  <button onClick={() => toggleAktif(f.id_faq)} title="Klik untuk mengaktifkan/menonaktifkan" aria-label={`Ubah status ${f.pertanyaan}`}>
                    <Lencana tone={f.aktif ? 'hijau' : 'abu'}>{f.aktif ? 'Aktif' : 'Nonaktif'}</Lencana>
                  </button>
                </div>
                <p className="mt-2 font-inter text-xs leading-relaxed text-mako">{f.jawaban}</p>
                {f.kata_kunci && (
                  <p className="mt-2 font-inter text-[11px] text-mako">
                    Kata kunci: <span className="font-semibold text-zodiac">{f.kata_kunci}</span>
                  </p>
                )}
                <div className="mt-4 flex gap-2">
                  <Tombol varian="pelan" onClick={() => bukaForm({ ...f })}><Pencil size={13} /> Ubah</Tombol>
                  <Tombol
                    varian="pelan"
                    className="!text-thunderbird"
                    onClick={() => setTargetHapus(f)}
                  >
                    <Trash2 size={13} /> Hapus
                  </Tombol>
                </div>
              </Kartu>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <Modal judul={form.id_faq ? 'Ubah FAQ' : 'Tambah FAQ'} onTutup={() => setForm(null)}>
          <form onSubmit={kirim} className="space-y-4">
            {galatModal && (
              <p role="alert" className="rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-xs font-medium text-thunderbird">
                {galatModal}
              </p>
            )}
            <Isian label="Pertanyaan">
              <input value={form.pertanyaan} onChange={(e) => setForm({ ...form, pertanyaan: e.target.value })} className={inputAdmin} required />
            </Isian>
            <Isian label="Kata kunci" bantuan="Pisahkan dengan koma. Contoh: kemitraan, grosir, harga">
              <input value={form.kata_kunci} onChange={(e) => setForm({ ...form, kata_kunci: e.target.value })} className={inputAdmin} />
            </Isian>
            <Isian label="Jawaban">
              <textarea value={form.jawaban} onChange={(e) => setForm({ ...form, jawaban: e.target.value })} rows={4} className={inputAdmin} required />
            </Isian>
            <label className="flex items-center gap-2 font-inter text-xs text-zodiac">
              <input type="checkbox" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} />
              Aktif (dipakai chatbot)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Tombol varian="garis" disabled={menyimpan} onClick={() => setForm(null)}>Batal</Tombol>
              <Tombol type="submit" disabled={menyimpan}>{menyimpan ? 'Menyimpan...' : 'Simpan'}</Tombol>
            </div>
          </form>
        </Modal>
      )}
      {targetHapus && (
        <DialogKonfirmasi
          judul="Hapus FAQ Chatbot?"
          deskripsi="FAQ ini akan dihapus permanen dan tidak lagi dipakai chatbot website maupun WhatsApp."
          detail={[
            ['Pertanyaan', targetHapus.pertanyaan],
            ...(targetHapus.kata_kunci ? [['Kata kunci', targetHapus.kata_kunci]] : []),
          ]}
          nada="bahaya"
          labelKonfirmasi="Ya, Hapus FAQ"
          memproses={menghapus}
          onKonfirmasi={konfirmasiHapus}
          onTutup={() => setTargetHapus(null)}
        />
      )}
    </>
  )
}
