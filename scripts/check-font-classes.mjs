/**
 * Fails the build when the pages ask for font classes the stylesheets do
 * not define.
 *
 *   node scripts/check-font-classes.mjs        (runs after `next build`)
 *
 * `next/font` puts generated classes on <html> (`__variable_ab12cd`) and
 * writes the matching rules into a CSS file. They come from two separate
 * compilations. On 2026-12-07 a Vercel preview shipped with the two out of
 * step (one side fresh, the other out of the build cache): the font
 * variables were undefined and the whole site rendered in the browser's
 * default serif, with a green build and green tests. This check reads what
 * was actually built and stops that deployment instead of publishing it.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = join(process.cwd(), '.next')
const appDir = join(root, 'server', 'app')
const cssDir = join(root, 'static', 'css')

function walk(dir, ext, out = []) {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, ext, out)
    else if (entry.name.endsWith(ext)) out.push(path)
  }
  return out
}

const css = walk(cssDir, '.css')
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')
const defined = new Set(css.match(/__(?:variable|className)_[0-9a-f]{6}/g) ?? [])

const pages = walk(appDir, '.html')
const missing = new Map()
let checked = 0
for (const file of pages) {
  const html = readFileSync(file, 'utf8')
  const tag = html.match(/<html[^>]*>/)?.[0] ?? ''
  const used = tag.match(/__(?:variable|className)_[0-9a-f]{6}/g) ?? []
  if (used.length) checked += 1
  for (const cls of used) {
    if (!defined.has(cls)) missing.set(cls, file.slice(appDir.length + 1))
  }
}

if (missing.size > 0) {
  console.error('\n✗ Font classes on <html> that no stylesheet defines:')
  for (const [cls, file] of missing) console.error(`    ${cls}  (first seen in ${file})`)
  console.error(
    '\n  The site would render in the browser default font. This is a stale build\n' +
      '  cache: rebuild without it (on Vercel, Redeploy with "Use existing Build Cache" off).\n'
  )
  process.exit(1)
}

if (checked === 0) {
  // Nothing prerendered to read. Say so rather than pass silently.
  console.warn('check-font-classes: no prerendered page carried font classes; nothing was verified.')
} else {
  console.log(`✓ Font classes consistent across ${checked} prerendered pages (${defined.size} defined).`)
}
