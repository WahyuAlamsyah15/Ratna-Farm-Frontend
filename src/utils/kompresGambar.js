export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024
const TARGET_COMPRESS_BYTES = Math.floor(2.8 * 1024 * 1024)
const DIRECT_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export function formatUkuran(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function muatGambar(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('File bukan gambar yang valid.'))
    }
    img.src = url
  })
}

function canvasKeBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), type, quality))
}

export async function kompresGambarJikaPerlu(file) {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).')
  }
  if (file.size <= MAX_UPLOAD_BYTES && DIRECT_MIMES.has(file.type)) {
    return { blob: file, dikompres: false, ukuranAwal: file.size, ukuranAkhir: file.size }
  }

  const img = await muatGambar(file)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const maxDimensi = [1600, 1200, 900]
  const kualitasList = [0.84, 0.7, 0.56, 0.42]

  for (const batas of maxDimensi) {
    const skala = Math.min(1, batas / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    canvas.width = Math.max(1, Math.round(img.naturalWidth * skala))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * skala))
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    for (const q of kualitasList) {
      let blob = await canvasKeBlob(canvas, 'image/webp', q)
      if (!blob || !DIRECT_MIMES.has(blob.type)) {
        blob = await canvasKeBlob(canvas, 'image/jpeg', q)
      }
      if (blob && blob.size <= TARGET_COMPRESS_BYTES) {
        return { blob, dikompres: true, ukuranAwal: file.size, ukuranAkhir: blob.size }
      }
    }
  }
  throw new Error('Foto terlalu besar untuk dikompres di bawah 3 MB. Pilih gambar dengan resolusi lebih kecil.')
}
