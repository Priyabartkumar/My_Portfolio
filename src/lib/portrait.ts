/**
 * Turns the portrait photograph into a particle cloud.
 *
 * The source image already has its background cut to transparent, so sampling
 * is "every pixel with alpha". The hard part is legibility: sample uniformly
 * and the white shirt — a huge flat bright area — eats the particle budget and
 * the face dissolves into a silhouette. So each pixel is scored by local
 * contrast, and that score drives three things: whether the pixel is sampled at
 * all, how large its particle is, and how brightly it burns. Detail (eyes,
 * glasses, hair, the line of the jaw) survives; flat areas thin out.
 *
 * A vertical falloff retires the shoulders so the head carries the frame.
 */

export interface PortraitCloud {
  positions: Float32Array
  colors: Float32Array
  /** Per-particle size multiplier, weighted by local detail. */
  scales: Float32Array
  count: number
  /** Source aspect, so the caller can frame the camera. */
  aspect: number
}

const MAX_SAMPLE_WIDTH = 460

export async function samplePortrait(
  src: string,
  wanted: number,
  height = 3.1,
): Promise<PortraitCloud> {
  const img = await loadImage(src)

  const w = Math.min(MAX_SAMPLE_WIDTH, img.naturalWidth)
  const h = Math.round((img.naturalHeight / img.naturalWidth) * w)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('2D canvas unavailable')
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data

  // Luminance map, used for both the contrast score and the relief.
  const lum = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const o = i * 4
    lum[i] =
      data[o + 3] > 40
        ? (data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114) / 255
        : -1 // transparent
  }

  /** Local contrast: how far this pixel sits from its neighbourhood. */
  const detailAt = (x: number, y: number) => {
    const c = lum[y * w + x]
    if (c < 0) return 0
    let sum = 0
    let n = 0
    for (const [dx, dy] of OFFSETS) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
      const v = lum[ny * w + nx]
      if (v < 0) {
        // A silhouette edge is the strongest detail there is.
        return 1
      }
      sum += v
      n++
    }
    return n === 0 ? 0 : Math.min(1, Math.abs(c - sum / n) * 7)
  }

  // Score every opaque pixel, then keep the ones worth keeping.
  const candidates: { i: number; detail: number }[] = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (lum[i] < 0) continue
      const detail = detailAt(x, y)
      // Flat regions keep a thin, even scatter; detail is kept almost entirely.
      const keep = 0.2 + detail * 0.8
      // Shoulders and chest recede so the head carries the composition.
      const vertical = 1 - Math.max(0, y / h - 0.56) * 1.55
      if (Math.random() < keep * Math.max(0.08, vertical)) {
        candidates.push({ i, detail })
      }
    }
  }

  const count = Math.min(wanted, candidates.length)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const scales = new Float32Array(count)

  const aspect = w / h
  const scaleY = height
  const scaleX = height * aspect

  // Even stride through the scored list: no clumps, no repeats.
  const stride = candidates.length / count

  for (let n = 0; n < count; n++) {
    const { i: pick, detail } = candidates[Math.floor(n * stride)]
    const px = pick % w
    const py = Math.floor(pick / w)
    const o = pick * 4

    const r = data[o] / 255
    const g = data[o + 1] / 255
    const b = data[o + 2] / 255
    const l = lum[pick]

    // Sub-pixel jitter stops the cloud from looking like a printed halftone.
    const u = px / w + (Math.random() - 0.5) / w
    const v = py / h + (Math.random() - 0.5) / h

    // Bow the plane into a shallow shell, then let bright pixels sit forward.
    const nx = (u - 0.5) * 2
    const ny = (v - 0.5) * 2
    const bow = Math.max(0, 1 - (nx * nx + ny * ny)) * 0.42

    positions[n * 3] = (u - 0.5) * scaleX
    positions[n * 3 + 1] = (0.5 - v) * scaleY
    positions[n * 3 + 2] = bow + (l - 0.5) * 0.16

    // Grade toward the scene palette — a warm bone/brass bias rather than a
    // colour wash, so the cloud still reads as a photograph of a person. Detail
    // burns hotter so features survive the additive blend.
    const gain = 0.46 + detail * 0.95
    colors[n * 3] = (r * 0.66 + l * 0.46 + 0.05) * gain
    colors[n * 3 + 1] = (g * 0.6 + l * 0.34 + 0.02) * gain
    colors[n * 3 + 2] = (b * 0.52 + l * 0.18) * gain

    const fade = 1 - Math.max(0, v - 0.58) * 1.3
    scales[n] = (0.5 + detail * 1.15) * Math.max(0.25, fade)
  }

  return { positions, colors, scales, count, aspect }
}

const OFFSETS: [number, number][] = [
  [-2, 0],
  [2, 0],
  [0, -2],
  [0, 2],
  [-2, -2],
  [2, 2],
]

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Could not load portrait: ${src}`))
    img.src = src
  })
}
