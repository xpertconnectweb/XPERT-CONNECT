import crypto from 'node:crypto'
import fs from 'node:fs'
import bcrypt from 'bcryptjs'
import type { APIRequestContext, Browser, BrowserContext, Page } from '@playwright/test'
import { test as base, expect } from '../../fixtures/factories'
import { createServiceClient } from '../../helpers/supabase-admin'
import { rand, resendTestAddress } from '../../helpers/namespace'

/**
 * Reports and messages between a clinic and a firm, which Xpert Connect is
 * told about but cannot open.
 *
 * Every test makes its OWN clinic, firm and logins. The demo accounts belong
 * to organisations with real addresses on file, and sending a report emails
 * the firm.
 */
const PASSWORD = `e2e-${crypto.randomBytes(9).toString('hex')}`
const MB = 1024 * 1024
const pdf = (bytes: number) => Buffer.concat([Buffer.from('%PDF-1.7\n'), crypto.randomBytes(bytes - 9)])
const png = (bytes: number) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), crypto.randomBytes(bytes - 4)])

interface Case {
  referralId: string
  patient: string
  clinicUser: string
  lawyerUser: string
}

const test = base.extend<{ caseOf: () => Promise<Case> }>({
  caseOf: async ({ ns, createClinic, createLawyer, createUser, createReferral }, use) => {
    const password = await bcrypt.hash(PASSWORD, 10)
    await use(async () => {
      const [clinic, firm] = await Promise.all([
        createClinic({ email: resendTestAddress() }),
        createLawyer({ email: resendTestAddress() }),
      ])
      // No email on the users: the organisation's own address is enough, and
      // each extra one is a real send out of the daily quota.
      const clinicUser = await createUser({ role: 'clinic', clinic_id: clinic.id, password, email: '', name: `${ns}clinic` })
      const lawyerUser = await createUser({ role: 'lawyer', lawyer_id: firm.id, password, email: '', name: `${ns}lawyer` })
      // Unique per call: the name is how each page finds the row, and two
      // browsers running the same test share its namespace.
      const patient_name = `${ns}patient-${rand()}`
      const referral = await createReferral({ clinic_id: clinic.id, lawyer_id: firm.id, patient_name })
      return {
        referralId: referral.id,
        patient: referral.patient_name,
        clinicUser: clinicUser.username,
        lawyerUser: lawyerUser.username,
      }
    })
  },
})

/**
 * An address of its own for each browser. The login allows 20 tries per
 * address every 15 minutes, and this file alone signs in a dozen times, so
 * sharing one would lock out whichever spec runs next. On Vercel the platform
 * overwrites this header; it only works against a local server.
 */
const ownAddress = () => ({ 'x-forwarded-for': `10.${crypto.randomInt(256)}.${crypto.randomInt(256)}.${crypto.randomInt(1, 255)}` })

async function signIn(browser: Browser, username: string): Promise<BrowserContext> {
  const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce', extraHTTPHeaders: ownAddress() })
  const { csrfToken } = await (await context.request.get('/api/auth/csrf')).json()
  const res = await context.request.post('/api/auth/callback/credentials', {
    form: { csrfToken, username, password: PASSWORD, json: 'true' },
  })
  expect(res.status()).toBeLessThan(400)
  return context
}

const adminContext = (browser: Browser) =>
  browser.newContext({
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    storageState: '.auth/admin.json',
    reducedMotion: 'reduce',
  })

const caseButton = (page: Page, patient: string) =>
  page.getByRole('button', { name: `Reports and messages for ${patient}` }).and(page.locator(':visible'))

// Also needs scripts/migrations/2027-03-case-files.sql in the target database.
test.skip(!process.env.CASE_FILES_KEY, 'CASE_FILES_KEY is not set; the feature is switched off without it')

async function openCase(page: Page, patient: string) {
  await page.goto('/professionals/referrals')
  await caseButton(page, patient).click()
  await expect(page.getByTestId('report-initial_report')).toBeVisible({ timeout: 30_000 })
}

const slot = (page: Page, type: string) => page.getByTestId(`report-${type}`)
const api = (id: string, path: string) => `/api/professionals/referrals/${id}/${path}`

async function sendViaApi(request: APIRequestContext, referralId: string, bytes: Buffer, fileName = 'report.pdf') {
  const started = await request.post(api(referralId, 'documents'), {
    data: { docType: 'initial_report', fileName, sizeBytes: bytes.length },
  })
  expect(started.status()).toBe(201)
  const { documentId } = await started.json()
  for (let i = 0; i * 3 * MB < bytes.length; i++) {
    const part = await request.put(api(referralId, `documents/${documentId}/chunks/${i}`), {
      data: bytes.subarray(i * 3 * MB, (i + 1) * 3 * MB),
      headers: { 'Content-Type': 'application/octet-stream' },
    })
    expect(part.status()).toBe(200)
  }
  expect((await request.post(api(referralId, `documents/${documentId}`))).status()).toBe(200)
  return documentId as string
}

test('the clinic sends the three reports, the attorney downloads them, both write, and the admin only sees that it happened', async ({ browser, caseOf }) => {
  test.setTimeout(240_000)
  const c = await caseOf()
  const [clinicCtx, lawyerCtx, adminCtx] = await Promise.all([
    signIn(browser, c.clinicUser),
    signIn(browser, c.lawyerUser),
    adminContext(browser),
  ])
  const [clinic, lawyer, admin] = await Promise.all([clinicCtx.newPage(), lawyerCtx.newPage(), adminCtx.newPage()])

  const files = {
    // Over 3 MiB: it travels in three parts.
    initial_report: { name: 'Informe inicial José #1.pdf', mimeType: 'application/pdf', buffer: pdf(7 * MB + 123) },
    mri_report: { name: 'mri scan.png', mimeType: 'image/png', buffer: png(40_000) },
    final_report: { name: 'final.pdf', mimeType: 'application/pdf', buffer: pdf(3 * MB) },
  }

  await test.step('the clinic uploads all three', async () => {
    await openCase(clinic, c.patient)
    for (const [type, file] of Object.entries(files)) {
      await expect(slot(clinic, type)).toContainText('Not sent yet')
      await slot(clinic, type).locator('input[type=file]').setInputFiles(file)
      await expect(slot(clinic, type)).toContainText(file.name, { timeout: 60_000 })
      await expect(slot(clinic, type)).toContainText('Not downloaded yet')
    }
    // It can take a report back, but not open one.
    await expect(clinic.getByRole('link', { name: /download/i })).toHaveCount(0)
  })

  await test.step('the clinic writes to the attorney', async () => {
    await clinic.getByRole('textbox', { name: /^Message to/ }).fill('Pain score < 4 and falling.\nMRI is attached.')
    await clinic.getByRole('button', { name: 'Send', exact: true }).click()
    await expect(clinic.getByTestId('case-messages')).toContainText('Pain score < 4 and falling.')
  })

  await test.step('the attorney is told, and gets the exact files', async () => {
    await lawyer.goto('/professionals/referrals')
    const button = lawyer.getByRole('button', { name: `Reports and messages for ${c.patient} (new)` }).and(lawyer.locator(':visible'))
    await expect(button.locator('[data-sent=true]')).toHaveCount(3, { timeout: 30_000 })
    await button.click()
    await expect(lawyer.getByTestId('case-messages')).toContainText('MRI is attached.')
    for (const [type, file] of Object.entries(files)) {
      const waiting = lawyer.waitForEvent('download')
      await slot(lawyer, type).getByRole('link', { name: /download/i }).click()
      const download = await waiting
      expect(download.suggestedFilename()).toBe(file.name)
      expect(fs.readFileSync(await download.path()).equals(file.buffer)).toBe(true)
    }
    await expect(lawyer.getByRole('button', { name: /upload|remove|add another/i })).toHaveCount(0)
  })

  await test.step('the attorney answers and the badge clears', async () => {
    await lawyer.getByRole('textbox', { name: /^Message to/ }).fill('Received, thank you.')
    await lawyer.getByRole('button', { name: 'Send', exact: true }).click()
    await expect(lawyer.getByTestId('case-messages')).toContainText('Received, thank you.')
    await lawyer.getByRole('button', { name: 'Close' }).click()
    await expect(caseButton(lawyer, c.patient)).toBeVisible()
    await expect(lawyer.getByRole('button', { name: `Reports and messages for ${c.patient} (new)` })).toHaveCount(0)
  })

  await test.step('the clinic sees the answer and the downloads', async () => {
    await clinic.reload()
    await clinic.getByRole('button', { name: `Reports and messages for ${c.patient} (new)` }).and(clinic.locator(':visible')).click()
    await expect(clinic.getByTestId('case-messages')).toContainText('Received, thank you.')
    for (const type of Object.keys(files)) await expect(slot(clinic, type)).toContainText('Downloaded')
  })

  await test.step('the admin sees which reports were sent, and none of the content', async () => {
    const seen: string[] = []
    admin.on('response', async (res) => {
      if (res.url().includes('/api/')) seen.push(await res.text().catch(() => ''))
    })
    await admin.goto('/admin/referrals')
    const row = admin.getByRole('row').filter({ hasText: c.patient })
    await expect(row.locator('[data-sent=true]')).toHaveCount(3, { timeout: 60_000 })
    await expect(row.getByRole('button', { name: /reports and messages/i })).toHaveCount(0)
    await admin.goto('/admin/activity')
    await expect(admin.getByText('Report sent').and(admin.locator('td *')).first()).toBeVisible({ timeout: 60_000 })
    await admin.waitForLoadState('networkidle')
    const everything = seen.join('\n') + (await admin.content())
    expect(everything).toContain('case_report_sent')
    for (const secret of [...Object.values(files).map((f) => f.name), 'Pain score', 'Received, thank you']) {
      expect(everything).not.toContain(secret)
    }
  })

  await test.step('the clinic takes one back', async () => {
    await slot(clinic, 'final_report').getByRole('button', { name: 'Remove final.pdf' }).click()
    await slot(clinic, 'final_report').getByRole('button', { name: 'Remove', exact: true }).click()
    await expect(slot(clinic, 'final_report')).toContainText('Not sent yet')
    await expect(slot(clinic, 'mri_report')).toContainText('mri scan.png')
  })

  await test.step('deleting the referral leaves no file behind', async () => {
    const supabase = createServiceClient()
    const { data: docs } = await supabase.from('case_documents').select('id').eq('referral_id', c.referralId)
    expect(docs).toHaveLength(2)
    expect((await admin.request.delete(`/api/professionals/referrals/${c.referralId}`)).status()).toBe(200)
    for (const d of docs ?? []) {
      const { data: objects } = await supabase.storage.from('case-files').list(d.id as string)
      expect(objects).toEqual([])
    }
  })

  await Promise.all([clinicCtx.close(), lawyerCtx.close(), adminCtx.close()])
})

test('nobody else can open a case, and what is stored is unreadable', async ({ browser, request, caseOf }) => {
  test.setTimeout(180_000)
  const [mine, other] = [await caseOf(), await caseOf()]
  const [clinic, lawyer, otherClinic, otherLawyer, admin] = await Promise.all([
    signIn(browser, mine.clinicUser),
    signIn(browser, mine.lawyerUser),
    signIn(browser, other.clinicUser),
    signIn(browser, other.lawyerUser),
    adminContext(browser),
  ])
  const id = mine.referralId
  const secret = pdf(50_000)
  secret.write('PATIENT HAS A HERNIATED DISC', 100)
  const documentId = await sendViaApi(clinic.request, id, secret, 'herniated-disc.pdf')
  expect((await lawyer.request.post(api(id, 'messages'), { data: { body: 'herniated disc, confirmed' } })).status()).toBe(201)

  const everyWayIn = (r: APIRequestContext) =>
    Promise.all([
      r.get(api(id, 'case-file')),
      r.get(api(id, `documents/${documentId}`)),
      r.post(api(id, 'messages'), { data: { body: 'hello' } }),
      r.post(api(id, 'documents'), { data: { docType: 'mri_report', fileName: 'a.pdf', sizeBytes: 10 } }),
      r.delete(api(id, `documents/${documentId}`)),
    ]).then((all) => all.map((res) => res.status()))

  expect(await everyWayIn(admin.request)).toEqual([403, 403, 403, 403, 403])
  expect(await everyWayIn(otherClinic.request)).toEqual([404, 404, 404, 404, 404])
  expect(await everyWayIn(otherLawyer.request)).toEqual([404, 404, 404, 404, 404])
  expect(await everyWayIn(request)).toEqual([401, 401, 401, 401, 401])
  // Another case's report through one's own referral.
  expect((await otherLawyer.request.get(api(other.referralId, `documents/${documentId}`))).status()).toBe(404)
  expect((await clinic.request.get(api(id, `documents/${documentId}`))).status()).toBe(403)
  expect((await lawyer.request.delete(api(id, `documents/${documentId}`))).status()).toBe(403)

  const supabase = createServiceClient()
  const [doc, messages, object] = await Promise.all([
    supabase.from('case_documents').select('*').eq('id', documentId).single(),
    supabase.from('case_messages').select('*').eq('referral_id', id),
    supabase.storage.from('case-files').download(`${documentId}/0`),
  ])
  const stored = Buffer.from(await object.data!.arrayBuffer())
  expect(stored.length).toBe(secret.length + 28)
  for (const text of [stored.toString('latin1'), JSON.stringify(doc.data), JSON.stringify(messages.data)]) {
    expect(text).not.toMatch(/herniated|%PDF/i)
  }
  const publicUrl = supabase.storage.from('case-files').getPublicUrl(`${documentId}/0`).data.publicUrl
  expect((await request.get(publicUrl)).ok()).toBe(false)

  // It is still there, untouched, for the one person it was sent to.
  const download = await lawyer.request.get(api(id, `documents/${documentId}`))
  expect((await download.body()).equals(secret)).toBe(true)
  await Promise.all([clinic, lawyer, otherClinic, otherLawyer, admin].map((ctx) => ctx.close()))
})

test('a wrong file is refused with a reason, and a dropped connection is retried', async ({ browser, caseOf }) => {
  test.setTimeout(150_000)
  const c = await caseOf()
  const ctx = await signIn(browser, c.clinicUser)
  const page = await ctx.newPage()
  await openCase(page, c.patient)
  const initial = slot(page, 'initial_report')
  const input = initial.locator('input[type=file]')

  await input.setInputFiles({ name: 'setup.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') })
  await expect(initial.getByRole('alert')).toContainText('not accepted')
  await input.setInputFiles({ name: 'renamed.pdf', mimeType: 'application/pdf', buffer: Buffer.from('MZ this is a program') })
  await expect(initial.getByRole('alert')).toContainText('does not look like a valid document')
  await input.setInputFiles({ name: 'huge.pdf', mimeType: 'application/pdf', buffer: pdf(25 * MB + 1) })
  await expect(initial.getByRole('alert')).toContainText('too large')
  await expect(initial).toContainText('Not sent yet')

  let dropped = 0
  await page.route('**/chunks/1', (route) => (dropped++ === 0 ? route.abort('connectionreset') : route.continue()))
  await input.setInputFiles({ name: 'good.pdf', mimeType: 'application/pdf', buffer: pdf(4 * MB) })
  await expect(initial).toContainText('good.pdf', { timeout: 60_000 })
  expect(dropped).toBeGreaterThan(1)
  await expect(initial.getByRole('alert')).toHaveCount(0)
  await ctx.close()
})

test('the email link opens the case after signing in, on a phone', async ({ browser, caseOf }) => {
  test.setTimeout(150_000)
  const c = await caseOf()
  const clinic = await signIn(browser, c.clinicUser)
  await sendViaApi(clinic.request, c.referralId, pdf(2000), 'phone.pdf')
  await clinic.close()

  const ctx = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
    extraHTTPHeaders: ownAddress(),
  })
  const page = await ctx.newPage()
  // The session request is the first thing the page does once it is interactive.
  // Text typed before that is lost, and only a robot is that fast.
  const interactive = page.waitForResponse('**/api/auth/session')
  await page.goto(`/professionals/referrals?case=${c.referralId}`)
  await interactive
  await expect(page).toHaveURL(/\/professionals\/login/)
  await page.getByLabel(/username/i).fill(c.lawyerUser)
  await page.getByLabel(/^password/i).fill(PASSWORD)
  await page.getByRole('button', { name: /sign in|log in/i }).click()

  await expect(page.getByRole('dialog')).toContainText('phone.pdf', { timeout: 60_000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  const link = page.getByRole('link', { name: 'Download phone.pdf' })
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(40)
  const waiting = page.waitForEvent('download')
  await link.tap()
  expect((await waiting).suggestedFilename()).toBe('phone.pdf')

  // Closing forgets the link, so a reload does not open it again.
  await page.getByRole('button', { name: 'Close' }).tap()
  await expect(page).toHaveURL(/\/professionals\/referrals$/)

  // Someone else's id in the address opens nothing.
  await page.goto('/professionals/referrals?case=not-mine')
  await expect(caseButton(page, c.patient)).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await ctx.close()
})
