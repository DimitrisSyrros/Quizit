// Builds the landing poster from design/landing-source.png:
// 1. paints the baked-in English tagline out with the poster's own paper texture,
// 2. saves design/landing-clean.png, 3. encodes the WebP sizes the landing screen uses.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const src = readFileSync(new URL('../design/landing-source.png', import.meta.url)).toString('base64')
// Tagline box and a clean strip of paper just below it (source pixels).
const BOX = { x: 376, y: 390, w: 358, h: 142 }
const STRIP = { x: 425, y: 530, w: 170, h: 22 }

const browser = await chromium.launch()
const page = await browser.newPage()
const out = await page.evaluate(
  async ({ src, BOX, STRIP }) => {
    const img = new Image()
    img.src = `data:image/png;base64,${src}`
    await img.decode()
    const base = document.createElement('canvas')
    base.width = img.naturalWidth
    base.height = img.naturalHeight
    const g = base.getContext('2d')
    g.drawImage(img, 0, 0)

    // Patch: tile the clean strip (mirrored every other tile so seams match), then feather it in.
    const patch = document.createElement('canvas')
    patch.width = BOX.w
    patch.height = BOX.h
    const p = patch.getContext('2d')
    for (let y = 0, row = 0; y < BOX.h; y += STRIP.h, row++)
      for (let x = 0, col = 0; x < BOX.w; x += STRIP.w, col++) {
        p.save()
        p.translate(x + (col % 2 ? STRIP.w : 0), y + (row % 2 ? STRIP.h : 0))
        p.scale(col % 2 ? -1 : 1, row % 2 ? -1 : 1)
        p.drawImage(base, STRIP.x, STRIP.y, STRIP.w, STRIP.h, 0, 0, STRIP.w, STRIP.h)
        p.restore()
      }
    // soften tile seams
    const soft = document.createElement('canvas')
    soft.width = BOX.w
    soft.height = BOX.h
    const s = soft.getContext('2d')
    s.filter = 'blur(1.2px)'
    s.drawImage(patch, 0, 0)
    // feathered mask
    const mask = document.createElement('canvas')
    mask.width = BOX.w
    mask.height = BOX.h
    const m = mask.getContext('2d')
    m.filter = 'blur(3px)'
    m.fillStyle = '#000'
    m.fillRect(5, 5, BOX.w - 10, BOX.h - 10)
    s.filter = 'none'
    s.globalCompositeOperation = 'destination-in'
    s.drawImage(mask, 0, 0)
    g.drawImage(soft, BOX.x, BOX.y)

    const encode = (width, type, q) => {
      const c = document.createElement('canvas')
      c.width = width
      c.height = Math.round((base.height * width) / base.width)
      const cg = c.getContext('2d')
      cg.imageSmoothingQuality = 'high'
      cg.drawImage(base, 0, 0, c.width, c.height)
      return c.toDataURL(type, q).split(',')[1]
    }
    return {
      clean: encode(base.width, 'image/png'),
      w540: encode(540, 'image/webp', 0.6),
      w720: encode(720, 'image/webp', 0.6),
      w1086: encode(1086, 'image/webp', 0.6),
    }
  },
  { src, BOX, STRIP },
)
await browser.close()
const write = (path, b64) => writeFileSync(new URL(path, import.meta.url), Buffer.from(b64, 'base64'))
write('../design/landing-clean.png', out.clean)
write('../src/assets/landing-540.webp', out.w540)
write('../src/assets/landing-720.webp', out.w720)
write('../src/assets/landing-1086.webp', out.w1086)
