/**
 * Reports which typefaces a deployed site actually renders, page by page.
 *
 *   node scripts/ux/check-fonts.mjs https://www.844xpert.com
 *   node scripts/ux/check-fonts.mjs <preview url> --share=<_vercel_share token> --pages=/,/directory
 *
 * Exits 1 if any page renders text in a face other than the site's own
 * (Montserrat, Open Sans, and Geist in the admin), or if a font file the
 * page asked for never loaded.
 *
 * Why it exists: on 2026-12-07 a Vercel preview served every page in Times
 * New Roman. The build was green, the HTML was right, the tests passed
 * against a local build. Only a browser pointed at the deployed URL could
 * see it, so this is that browser. Run it against a deployment before
 * calling it verified.
 */
import { chromium } from '@playwright/test'

const args = process.argv.slice(2)
const base = (args.find((a) => !a.startsWith('--')) ?? '').replace(/\/$/, '')
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
if (!base) {
  console.error('usage: node scripts/ux/check-fonts.mjs <base url> [--share=token] [--pages=/,/directory]')
  process.exit(2)
}
const pages = (opt.pages ?? '/,/for-attorneys,/for-providers,/directory,/directory/attorneys,/directory/experts,/body-shops,/privacy,/professionals/login').split(',')
const ALLOWED = /^(montserrat|open ?sans|geist)/i

const probe = () => {
  const family = (el) =>
    getComputedStyle(el)
      .fontFamily.split(',')[0]
      .replace(/["']/g, '')
      .trim()
      .replace(/^__/, '')
      .replace(/_[0-9a-f]{6}$/i, '')
      .replace(/_/g, ' ')
  const visible = (el) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
  }
  const chars = {}
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.trim()
    const el = n.parentElement
    if (!text || !el || !visible(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue
    const f = family(el)
    chars[f] = (chars[f] || 0) + text.length
  }
  const h1 = document.querySelector('h1')
  const describe = (el) => {
    if (!el) return null
    const cs = getComputedStyle(el)
    return `${family(el)} ${cs.fontWeight} ${Math.round(parseFloat(cs.fontSize))}px`
  }
  const root = getComputedStyle(document.documentElement)
  return {
    chars,
    h1: describe(h1),
    body: describe(document.querySelector('main p, section p, p')),
    variables: {
      '--font-montserrat': root.getPropertyValue('--font-montserrat').trim() !== '',
      '--font-open-sans': root.getPropertyValue('--font-open-sans').trim() !== '',
    },
    loaded: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '').replace(/^__/, '').replace(/_[0-9a-f]{6}$/i, '')))],
    failed: [...document.fonts].filter((f) => f.status === 'error').map((f) => f.family),
  }
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()
if (opt.share) await page.goto(`${base}/?_vercel_share=${opt.share}`, { waitUntil: 'networkidle' })

let bad = 0
for (const path of pages) {
  const response = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 90_000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  const r = await page.evaluate(probe)
  const total = Object.values(r.chars).reduce((a, n) => a + n, 0) || 1
  const share = Object.entries(r.chars)
    .sort((a, b) => b[1] - a[1])
    .map(([f, n]) => `${f} ${Math.round((n / total) * 100)}%`)
  const foreign = Object.keys(r.chars).filter((f) => !ALLOWED.test(f))
  const problems = [
    ...foreign.map((f) => `text rendered in "${f}"`),
    ...Object.entries(r.variables).filter(([, ok]) => !ok).map(([v]) => `${v} is not defined`),
    ...r.failed.map((f) => `font file failed to load: ${f}`),
  ]
  if (problems.length) bad += 1
  console.log(`${problems.length ? '✗' : '✓'} ${path}  [${response?.status()}]`)
  console.log(`    text:   ${share.join(' · ')}`)
  console.log(`    h1:     ${r.h1}    body: ${r.body}`)
  console.log(`    loaded: ${r.loaded.join(', ') || 'none'}`)
  for (const p of problems) console.log(`    PROBLEM: ${p}`)
}
await browser.close()
console.log(bad ? `\n${bad} page(s) with font problems.` : '\nEvery page renders in the site typefaces.')
process.exit(bad ? 1 : 0)
