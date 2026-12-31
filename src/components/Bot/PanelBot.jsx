import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, SendHorizontal } from 'lucide-react'
import logo from '../../assets/logo.png'
import {
  menuBot, pesanAwal, balasBot, pesanLagi, pesanSelesai, pesanTeruskan,
  pesanMintaWa, pesanWaSalah, pesanBatal, pesanTerkirim,
} from '../../data/bot'
import { rapikanNomorWa } from '../../utils/alertAdmin'
import { kirimEskalasiBotApi, kirimPesanBotApi, pakaiApi } from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { useProduk } from '../../context/ProdukContext'

let urut = 0
const buatPesan = (dari, isi) => ({ id: ++urut, dari, ...isi })

function Avatar() {
  return (
    <img
      src={logo}
      alt=""
      className="h-7 w-7 shrink-0 rounded-full bg-white object-contain p-0.5 shadow"
    />
  )
}

const TINDAK_LANJUT = [
  { aksi: 'lagi', label: 'Ada pertanyaan lagi' },
  { aksi: 'admin', label: 'Minta dihubungi admin' },
  { aksi: 'selesai', label: 'Selesai' },
]

function GelembungBot({ pesan, onMenu, onTutup, onAksi }) {
  const tombolLanjut = !pesan.tindakLanjut
    ? []
    : pesan.tindakLanjut === 'tanpa-admin'
      ? TINDAK_LANJUT.filter((t) => t.aksi !== 'admin')
      : TINDAK_LANJUT
  return (
    <div className="flex items-start gap-2">
      <Avatar />
      <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-3 shadow-sm">
        <p className="whitespace-pre-line font-inter text-[12px] leading-relaxed text-zodiac">
          {pesan.teks}
        </p>

        {pesan.menu && (
          <ol className="mt-3 space-y-0.5">
            {menuBot.map((m) => (
              <li key={m.no}>
                <button
                  onClick={() => onMenu(m.no)}
                  className="w-full rounded-lg px-2 py-1 text-left font-inter text-[12px] text-zodiac hover:bg-zumthor"
                >
                  {m.no}. {m.label} {m.emoji}
                </button>
              </li>
            ))}
          </ol>
        )}

        {pesan.tautan && (
          <div className="mt-3 flex flex-wrap gap-2">
            {pesan.tautan.map((t) =>
              t.to ? (
                <Link
                  key={t.label}
                  to={t.to}
                  onClick={onTutup}
                  className="rounded-lg bg-zodiac px-3 py-1.5 font-jakarta text-[11px] font-bold text-white hover:brightness-125"
                >
                  {t.label}
                </Link>
              ) : (
                <a
                  key={t.label}
                  href={t.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-chateau px-3 py-1.5 font-jakarta text-[11px] font-bold text-white hover:brightness-110"
                >
                  {t.label}
                </a>
              ),
            )}
          </div>
        )}

        {tombolLanjut.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zumthor pt-3">
            {tombolLanjut.map((t) => (
              <button
                key={t.aksi}
                onClick={() => onAksi(t.aksi, t.label)}
                className="rounded-full border border-pelorous px-2.5 py-1 font-inter text-[11px] font-semibold text-zodiac hover:bg-zumthor"
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function GelembungUser({ pesan }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[80%] rounded-2xl rounded-tr-sm bg-chateau/25 px-3.5 py-2 font-inter text-[12px] text-zodiac shadow-sm">
        {pesan.teks}
      </p>
    </div>
  )
}

function Mengetik() {
  return (
    <div className="flex items-start gap-2">
      <Avatar />
      <div className="flex gap-1 rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-mako/50"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

export default function PanelBot({ buka, onTutup }) {
  const [pesan, setPesan] = useState(() => [buatPesan('bot', pesanAwal)])
  const [teks, setTeks] = useState('')
  const [mengetik, setMengetik] = useState(false)
  const daftarRef = useRef(null)
  const { pengguna, token: customerToken } = useAuth()
  const { produk } = useProduk()
  const alur = useRef(null)
  const idPercakapan = useRef(null)
  const sessionId = useRef(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `web-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  )
  const pertanyaanTerakhir = useRef('')

  useEffect(() => {
    const el = daftarRef.current
    if (!el) return
    const id = requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    })
    return () => cancelAnimationFrame(id)
  }, [pesan, mengetik, buka])

  async function kirimAlertKeServer(data) {
    if (!pakaiApi) {
      return { ok: false, pesanError: 'Server backend belum terkonfigurasi. Silakan hubungi WhatsApp CS kami langsung.' }
    }
    try {
      const res = await kirimEskalasiBotApi(
        {
          id_percakapan: idPercakapan.current,
          session_id: sessionId.current,
          kanal: 'WEBSITE',
          nama: data.nama,
          kontak: data.whatsapp,
          ringkasan: data.pertanyaan,
          alasan: data.alasan,
        },
        customerToken,
      )
      return { ok: true, waTerkirim: Boolean(res?.customer_wa_notified) }
    } catch (err) {
      return {
        ok: false,
        pesanError:
          err?.status === 429 || err?.status === 422
            ? err.message
            : 'Tidak dapat terhubung ke server saat ini. Coba lagi beberapa saat atau hubungi WhatsApp kami langsung.',
      }
    }
  }

  async function mulaiTeruskan(alasan, pertanyaan) {
    if (pengguna) {
      const data = { nama: pengguna.nama, whatsapp: pengguna.noWhatsapp, pertanyaan, alasan }
      const hasil = await kirimAlertKeServer(data)
      alur.current = null
      if (!hasil.ok) {
        return { teks: hasil.pesanError || 'Gagal mengirim permintaan. Coba lagi nanti.', tindakLanjut: 'tanpa-admin' }
      }
      return pesanTerkirim({ ...data, waTerkirim: hasil.waTerkirim })
    }
    alur.current = { tahap: 'nama', pertanyaan, alasan }
    return pesanTeruskan(alasan)
  }

  async function tentukanBalasan(bersih, aksi) {
    if (aksi === 'lagi') {
      alur.current = null
      return pesanLagi
    }
    if (aksi === 'selesai') {
      alur.current = null
      return pesanSelesai
    }
    if (aksi === 'admin') {
      return mulaiTeruskan('MINTA_DIHUBUNGI', pertanyaanTerakhir.current || 'Minta dihubungi admin')
    }

    if (alur.current) {
      if (/^(batal|menu)$/i.test(bersih)) {
        alur.current = null
        return pesanBatal
      }
      if (alur.current.tahap === 'nama') {
        alur.current = { ...alur.current, tahap: 'wa', nama: bersih }
        return pesanMintaWa(bersih)
      }
      const whatsapp = rapikanNomorWa(bersih)
      if (!whatsapp) return pesanWaSalah
      const data = {
        nama: alur.current.nama,
        whatsapp,
        pertanyaan: alur.current.pertanyaan,
        alasan: alur.current.alasan,
      }
      const hasil = await kirimAlertKeServer(data)
      alur.current = null
      if (!hasil.ok) {
        return { teks: hasil.pesanError || 'Gagal mengirim permintaan. Coba lagi nanti.', tindakLanjut: 'tanpa-admin' }
      }
      return pesanTerkirim({ ...data, waTerkirim: hasil.waTerkirim })
    }

    const bukanMenuAngka = !/^[1-7][.)]?$/.test(bersih)

    // Utamakan basis pengetahuan FAQ dinamis di BE_V2 (yang dikelola admin di /admin/faq)
    if (pakaiApi && bukanMenuAngka) {
      try {
        const res = await kirimPesanBotApi(
          {
            id_percakapan: idPercakapan.current,
            session_id: sessionId.current,
            kanal: 'WEBSITE',
            isi: bersih,
          },
          customerToken,
        )
        if (res?.id_percakapan) idPercakapan.current = res.id_percakapan
        if (res?.terjawab && res?.jawaban) {
          pertanyaanTerakhir.current = res.topik || bersih
          return {
            teks: res.jawaban,
            topik: res.topik || bersih,
            tindakLanjut: true,
          }
        }
      } catch (err) {
        return {
          teks:
            err?.status === 429
              ? err.message || 'Terlalu banyak pesan dalam waktu singkat. Coba lagi sebentar lagi ya 🙏'
              : 'Layanan asisten belum dapat terhubung ke server. Pastikan koneksi aktif lalu coba lagi.',
        }
      }
    }

    const hasil = balasBot(bersih, produk)
    if (hasil.teruskan) {
      const pertanyaan =
        hasil.teruskan === 'MINTA_DIHUBUNGI'
          ? pertanyaanTerakhir.current || 'Minta dihubungi admin'
          : bersih
      return mulaiTeruskan(hasil.teruskan, pertanyaan)
    }
    if (hasil.topik) pertanyaanTerakhir.current = /^\d/.test(bersih) ? hasil.topik : bersih
    return hasil
  }

  async function kirim(isi, aksi) {
    const bersih = isi.trim()
    if (!bersih || mengetik) return
    setPesan((lama) => [...lama, buatPesan('user', { teks: bersih })])
    setTeks('')
    setMengetik(true)
    const balasan = await tentukanBalasan(bersih, aksi)
    setPesan((lama) => [...lama, buatPesan('bot', balasan)])
    setMengetik(false)
  }

  function submit(e) {
    e.preventDefault()
    kirim(teks)
  }

  return (
    <div
      style={{
        position: 'fixed',
        right: 24,
        bottom: 88,
        zIndex: 55,
        width: 'min(360px, calc(100vw - 48px))',
        height: 'min(560px, calc(100dvh - 160px))',
        display: buka ? 'flex' : 'none',
        flexDirection: 'column',
      }}
      className="overflow-hidden rounded-3xl bg-white shadow-2xl"
    >
      <div className="flex shrink-0 items-center gap-3 bg-zodiac px-4 py-3 text-white">
        <button aria-label="Tutup chat" onClick={onTutup} className="hover:opacity-80">
          <ArrowLeft size={20} />
        </button>
        <Avatar />
        <p className="font-jakarta text-sm font-bold">Ratna Farm</p>
      </div>

      <div
        className="bg-zumthor/60"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          backgroundImage: 'radial-gradient(var(--bot-dot) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      >
        <div ref={daftarRef} className="flex-1 space-y-3 overflow-y-auto p-4" style={{ minHeight: 0 }}>
          {pesan.map((p) =>
            p.dari === 'bot' ? (
              <GelembungBot
                key={p.id}
                pesan={p}
                onMenu={(no) => kirim(String(no))}
                onTutup={onTutup}
                onAksi={(aksi, label) => kirim(label, aksi)}
              />
            ) : (
              <GelembungUser key={p.id} pesan={p} />
            ),
          )}
          {mengetik && <Mengetik />}
        </div>

        <form onSubmit={submit} className="shrink-0 p-3">
          <div className="flex items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 shadow-md ring-1 ring-zumthor transition focus-within:ring-2 focus-within:ring-pelorous">
            <input
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              placeholder="Ketik pesan Anda di sini..."
              className="min-w-0 flex-1 bg-transparent font-inter text-xs text-zodiac outline-none placeholder:text-mako/60"
            />
            <button
              type="submit"
              disabled={!teks.trim() || mengetik}
              aria-label="Kirim pesan"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zodiac text-white shadow-sm transition hover:bg-pelorous active:scale-95 disabled:cursor-not-allowed disabled:bg-zumthor disabled:text-mako/40 disabled:shadow-none"
            >
              <SendHorizontal size={15} />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
