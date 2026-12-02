// Shrinks a photo in the browser (phone photos are big), then uploads it to the PHP API.
const MAX_SIDE = 1600

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Cannot read image')) }
    img.src = url
  })
}

// If shrinking fails for any reason, the original file is sent instead.
async function shrink(file) {
  try {
    const img = await loadImage(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
    return blob || file
  } catch {
    return file
  }
}

export async function uploadPhoto(file) {
  const blob = await shrink(file)
  const body = new FormData()
  body.append('photo', blob, 'photo.jpg')
  const res = await fetch('/api/upload.php', { method: 'POST', body })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`)
  return data.photo // the saved file name
}

export const photoUrl = (name) => `/api/uploads/${name}`