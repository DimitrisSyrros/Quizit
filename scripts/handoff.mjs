// Builds the pass-and-play handoff animation from design/handoff-source.png:
// a 4 × 4 grid of 384 × 256 frames with 2 px dark dividers. Each frame is cropped 3 px in on every side
// (dividers out) and laid in one horizontal strip, read left to right, top to bottom, saved as
// src/assets/handoff.webp. The CSS steps through it (.handoff-anim in src/styles.css).
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const COLS = 4
const ROWS = 4
const CELL = { w: 384, h: 256 }
const INSET = 3
const QUALITY = 0.7

const src = readFileSync(new URL('../design/handoff-source.png', import.meta.url)).toString('base64')
const browser = await chromium.launch()
const page = await browser.newPage()
const webp = await page.evaluate(
  async ({ src, COLS, ROWS, CELL, INSET, QUALITY }) => {
    const img = new Image()
    img.src = `data:image/png;base64,${src}`
    await img.decode()
    const w = CELL.w - INSET * 2
    const h = CELL.h - INSET * 2
    const strip = document.createElement('canvas')
    strip.width = w * COLS * ROWS
    strip.height = h
    const g = strip.getContext('2d')
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        g.drawImage(img, c * CELL.w + INSET, r * CELL.h + INSET, w, h, (r * COLS + c) * w, 0, w, h)
    return strip.toDataURL('image/webp', QUALITY).split(',')[1]
  },
  { src, COLS, ROWS, CELL, INSET, QUALITY },
)
await browser.close()
const out = new URL('../src/assets/handoff.webp', import.meta.url)
writeFileSync(out, Buffer.from(webp, 'base64'))
console.log(`wrote ${out.pathname} (${Math.round(Buffer.from(webp, 'base64').length / 1024)} KB)`)
