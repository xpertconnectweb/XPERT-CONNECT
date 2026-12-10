import { test, expect } from '../../fixtures/factories'
import type { Page } from '@playwright/test'
import { createServiceClient } from '../../helpers/supabase-admin'
import { makeNamespace, resendTestAddress } from '../../helpers/namespace'

/**
 * The attorney-portal redesign (client design of 2026-12-03), end to end:
 * every path a visitor or an attorney can take through the new pages.
 *
 * Two tests write to the live project (a provider application and one real
 * directory lead) and mail INTERNAL_EMAIL: run the server with
 * INTERNAL_EMAIL=xpertconnect.web@gmail.com. Their rows are namespaced and
 * swept by the teardown.
 */

const NEW_PAGES = ['/', '/for-attorneys', '/for-providers', '/directory', '/directory/experts']

/** Fails the test on any uncaught error in the page. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('home: the client hero, the four tabs, and both buttons go where they say', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/')
    await expect(
      page.getByRole('heading', { level: 1, name: "Find the closest professional to your client's home or work." })
    ).toBeVisible()
    await expect(page.getByText('For personal injury attorneys and law firm staff')).toBeVisible()
    await expect(page.getByText('Free attorney portal')).toBeVisible()

    const primary = page.getByRole('navigation', { name: 'Primary' })
    for (const name of ['How It Works', 'For Attorneys / Law Firms', 'For Providers']) {
      await expect(primary.getByRole('link', { name })).toBeVisible()
    }
    await expect(page.getByRole('banner').getByRole('link', { name: 'Attorney Login' })).toHaveAttribute(
      'href',
      '/professionals/login'
    )

    // The Directory menu: six categories, closed again by Escape.
    await primary.getByRole('button', { name: 'Directory' }).click()
    for (const name of ['Attorneys', 'Body Shops', 'Experts', 'Nurse Record Reviewers', 'Realtors', 'Health & Life Insurance Agents']) {
      await expect(primary.getByRole('link', { name, exact: true })).toBeVisible()
    }
    await page.keyboard.press('Escape')
    await expect(primary.getByRole('link', { name: 'Realtors', exact: true })).toBeHidden()

    // "See How It Works" lands on the section; the floating Call Now is gone.
    await page.getByRole('main').getByRole('link', { name: 'See How It Works' }).click()
    await expect(page).toHaveURL(/#how-it-works$/)
    await expect(page.getByRole('heading', { name: 'How It Works' })).toBeInViewport()
    await expect(page.getByText('Call Now', { exact: true })).toHaveCount(0)

    // The two audience cards lead to their pages.
    await page.getByRole('link', { name: 'List Your Practice' }).click()
    await expect(page).toHaveURL(/\/for-providers#apply$/)
    expect(errors).toEqual([])
  })

  test('the new pages carry no em dash and throw no error', async ({ page }) => {
    const errors = watchErrors(page)
    for (const path of NEW_PAGES) {
      await page.goto(path)
      const text = await page.locator('body').innerText()
      expect(text.includes('—'), `em dash on ${path}`).toBe(false)
    }
    expect(errors).toEqual([])
  })

  test('an attorney signs in from the For Attorneys card and lands in the portal', async ({ page }) => {
    test.setTimeout(90_000)
    const username = process.env.E2E_LAWYER_USER
    const password = process.env.E2E_LAWYER_PASS
    test.skip(!username || !password, 'Missing E2E_LAWYER_USER/E2E_LAWYER_PASS')

    await page.goto('/for-attorneys')
    const card = page.locator('form').filter({ has: page.getByLabel('Username') })
    await card.getByLabel('Username').fill(username!)
    await card.getByLabel('Password').fill(password!)
    await card.getByRole('button', { name: 'Log in' }).click()
    // A lawyer is routed to the map by /professionals.
    await page.waitForURL(/\/professionals\/map/, { timeout: 60_000, waitUntil: 'commit' })
  })

  test('a wrong password on the card says so and keeps the visitor on the page', async ({ page }) => {
    await page.goto('/for-attorneys')
    await page.getByLabel('Username').fill('e2e-nobody-at-all')
    await page.getByLabel('Password').fill('not-the-password')
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    // Scoped to the card: Next's route announcer is also role=alert.
    const card = page.locator('form').filter({ has: page.getByLabel('Username') })
    await expect(card.getByRole('alert')).toContainText(/invalid username or password/i, { timeout: 30_000 })
    await expect(page).toHaveURL(/\/for-attorneys$/)
  })

  test('the CTA band and "New firm?" reach the request-access form', async ({ page }) => {
    await page.goto('/for-attorneys')
    await page.getByRole('link', { name: 'New firm? Request access' }).click()
    await expect(page).toHaveURL(/#request-access$/)
    await expect(page.getByRole('heading', { name: 'Request access', exact: true })).toBeInViewport()
  })

  test('a provider applies to be listed and admin sees the row', async ({ page }, testInfo) => {
    const ns = makeNamespace(testInfo)
    const email = resendTestAddress()
    await page.goto('/for-providers')
    await page.getByRole('link', { name: 'Apply to be listed' }).click()
    const form = page.locator('#apply form')
    await form.getByLabel('Practice or business name').fill(`${ns}Practice`)
    await form.getByLabel('Your name').fill(`${ns}applicant`)
    await form.getByLabel('Category').selectOption('Nurse record reviewer')
    await form.getByLabel('Specialty').fill('Medical chronologies')
    await form.getByLabel(/License number/).fill('RN0000000')
    await form.getByLabel('Email').fill(email)
    await form.getByLabel('Phone').fill('(407) 555-0123')
    await form.getByLabel('City').fill('Orlando')
    await form.getByLabel('Personal injury experience').selectOption('5 to 10 years')
    await form.getByRole('button', { name: 'Start your application' }).click()
    await expect(page.getByText('Thank you. Your application is in.')).toBeVisible({ timeout: 15_000 })

    const { data, error } = await createServiceClient()
      .from('contacts')
      .select('service, message')
      .eq('email', email)
      .single()
    expect(error).toBeNull()
    expect(data?.service).toBe('Provider application')
    expect(data?.message).toContain('Category: Nurse record reviewer')
    expect(data?.message).toContain('License number: RN0000000')
  })

  test('hub: a ZIP, an address, a wider radius and the category tabs', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/directory')
    const location = page.getByRole('textbox', { name: 'Location' })
    const search = page.getByRole('button', { name: 'Search', exact: true })

    await location.fill('33602')
    await search.click()
    await expect(page.getByRole('heading', { name: 'Attorneys near ZIP 33602' })).toBeVisible({ timeout: 15_000 })
    // The heading follows the URL at once; the results follow the fetch.
    await expect(page.getByTestId('hub-result').first()).toContainText(/\d+\.\d mi/, { timeout: 15_000 })
    const miles = async () =>
      (await page.getByTestId('hub-result').allInnerTexts()).map((t) => Number(/(\d+\.\d) mi/.exec(t)?.[1]))
    const first = await miles()
    expect(first.length).toBeGreaterThan(0)
    expect(first).toEqual([...first].sort((a, b) => a - b))

    // Each tab answers for its own category, still nearest first.
    for (const tab of ['Realtors', 'Experts', 'Insurance Agents', 'Body Shops']) {
      await page.getByRole('button', { name: new RegExp(`^${tab}`) }).click()
      await expect(page.getByRole('heading', { name: new RegExp(`near ZIP 33602$`) })).toContainText(
        tab === 'Insurance Agents' ? 'Health & Life Insurance Agents' : tab
      )
      const m = await miles()
      expect(m).toEqual([...m].sort((a, b) => a - b))
    }

    // A full street address resolves through its ZIP; 50 miles finds at least as much.
    await page.getByRole('button', { name: /^Attorneys/ }).click()
    const countAt = async () => Number(/^(\d+)/.exec((await page.locator('#results h2 + p').innerText()).replace(/,/g, ''))?.[1])
    const at10 = await countAt()
    await location.fill('400 N Tampa St, Tampa, FL 33602')
    await page.getByRole('combobox', { name: 'Distance' }).selectOption('50')
    await search.click()
    await expect(page).toHaveURL(/within=50/)
    await expect(page.locator('#results h2 + p')).toContainText('within 50 miles', { timeout: 15_000 })
    expect(await countAt()).toBeGreaterThanOrEqual(at10)

    // Somewhere that is not in Florida is refused, not guessed.
    // ("Atlantis" would not do: it is a town in Palm Beach County.)
    await location.fill('Zzyzx Road')
    await search.click()
    await expect(page.locator('#hub-location-error')).toContainText("couldn't place that in Florida")
    expect(errors).toEqual([])
  })

  test('hub: "Get information" opens the form of the listing\'s own directory', async ({ page }) => {
    let postedUrl = ''
    await page.route('**/api/public/pros/*/*/inquiry', async (route) => {
      postedUrl = route.request().url()
      await route.fulfill({
        json: { ok: true, contact: { id: 'x', name: 'Stub', phone: '(813) 555-0142', address: '1 Main St, Tampa, FL 33602' } },
      })
    })
    await page.goto('/directory?near=Tampa&within=25&tab=experts#results')
    await expect(page.getByRole('heading', { name: 'Experts near Tampa, FL' })).toBeVisible({ timeout: 15_000 })
    await page.getByTestId('hub-result').first().getByRole('button', { name: 'Get information' }).click()
    const modal = page.getByTestId('info-request-modal')
    await modal.getByLabel(/name/i).fill('E2E Visitor')
    await modal.getByLabel(/phone/i).fill('(305) 555-0199')
    await modal.getByLabel(/email/i).fill('e2e@example.com')
    await modal.getByTestId('info-request-submit').click()
    await expect(modal.getByTestId('info-request-contact').locator('a[href="tel:8135550142"]')).toBeVisible()
    expect(postedUrl).toMatch(/\/api\/public\/pros\/experts\/[^/]+\/inquiry$/)
  })

  test('every new category opens on its data, with no phone on the page', async ({ page, request }) => {
    for (const [category, label] of [
      ['experts', 'Experts'],
      ['nurse-reviewers', 'Nurse Record Reviewers'],
      ['realtors', 'Realtors'],
      ['insurance-agents', 'Health & Life Insurance Agents'],
    ]) {
      const feed = (await (await request.get(`/api/public/pros/${category}`)).json()) as unknown[]
      expect(feed.length, category).toBeGreaterThan(20)
      await page.goto(`/directory/${category}`)
      await expect(page.getByRole('heading', { level: 1, name: `${label} Directory` })).toBeVisible()
      await expect(page.getByTestId('pro-count')).toHaveAttribute('data-state', 'results', { timeout: 15_000 })
      expect(await page.getByTestId('pro-row').count()).toBeGreaterThanOrEqual(10)
      await expect(page.locator('main a[href^="tel:"]')).toHaveCount(0)
    }
  })

  test('a category search by city ranks by distance, and a real lead is recorded', async ({ page }, testInfo) => {
    const ns = makeNamespace(testInfo)
    await page.goto('/directory/realtors')
    await expect(page.getByTestId('pro-count')).toHaveAttribute('data-state', 'results', { timeout: 15_000 })
    await page.getByTestId('pro-search-input').fill('Naples')
    // Enter submits and closes the suggestions, which otherwise cover the first row.
    await page.getByTestId('pro-search-input').press('Enter')
    await expect(page.getByTestId('pro-count')).toContainText(/\d/)
    const firstRow = page.getByTestId('pro-row').first()
    await expect(firstRow).toContainText(/Naples|Collier/)

    // One real lead, end to end: the form reveals the contact and the row lands.
    await firstRow.getByTestId('firm-request-info').click()
    const modal = page.getByTestId('info-request-modal')
    await modal.getByLabel(/name/i).fill(`${ns}visitor`)
    await modal.getByLabel(/phone/i).fill('(239) 555-0100')
    await modal.getByLabel(/email/i).fill(`${ns}lead@e2e.test`)
    await modal.getByTestId('info-request-submit').click()
    await expect(modal.getByTestId('info-request-contact').locator('a[href^="tel:"]')).toBeVisible({ timeout: 15_000 })

    const { data } = await createServiceClient()
      .from('contacts')
      .select('service, message')
      .eq('email', `${ns}lead@e2e.test`)
      .single()
    expect(data?.service).toBe('Realtors directory')
    expect(data?.message).toMatch(/realtors-\d{5}-/)
  })

  // 2026-12-07: the client asked for the site's own typeface and for pages
  // that respond. Both are things a redesign can quietly lose again.
  test('every page headline is set in the site typeface, not a serif', async ({ page }) => {
    for (const path of ['/', '/for-attorneys', '/for-providers', '/directory', '/directory/attorneys', '/privacy']) {
      await page.goto(path)
      const fonts = await page.evaluate(async () => {
        await document.fonts.ready
        const root = getComputedStyle(document.documentElement)
        const first = (el: Element | null) => (el ? getComputedStyle(el).fontFamily : '')
        return {
          h1: first(document.querySelector('h1')),
          body: first(document.body),
          // The variables are what broke on the Vercel preview of 2026-12-07:
          // <html> carried classes the stylesheet did not define, both were
          // empty, and every page rendered in the browser's default serif.
          heading: root.getPropertyValue('--font-montserrat').trim(),
          text: root.getPropertyValue('--font-open-sans').trim(),
          loaded: Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family.toLowerCase()),
        }
      })
      expect(fonts.heading, `${path}: --font-montserrat`).not.toBe('')
      expect(fonts.text, `${path}: --font-open-sans`).not.toBe('')
      expect(fonts.h1, `${path}: h1`).toMatch(/montserrat/i)
      expect(fonts.body, `${path}: body`).toMatch(/open.?sans/i)
      expect(fonts.h1 + fonts.body, path).not.toMatch(/caslon|times/i)
      expect(fonts.loaded.some((f) => f.includes('montserrat')), `${path}: Montserrat file loaded`).toBe(true)
      expect(fonts.loaded.some((f) => /open.?sans/.test(f)), `${path}: Open Sans file loaded`).toBe(true)
    }
  })

  /**
   * Since 2026-12-10 the portal window holds a real map of the whole of
   * Florida with the real professionals on it (/api/public/hero-map).
   * The pointer stays over the picture from the first click, which holds
   * the tour still while the test drives it.
   */
  test('the Florida map on the home page answers to the visitor', async ({ page }) => {
    const errors = watchErrors(page)
    const feed = page.waitForResponse((r) => r.url().includes('/api/public/hero-map') && r.ok())
    await page.goto('/')
    const body = await (await feed).json()
    expect(body.medical.length).toBeGreaterThan(100)

    const picture = page.locator('#hero > div[aria-hidden="true"]').last()
    const map = picture.locator('.leaflet-container')
    await expect(map).toBeVisible()
    await expect(picture.locator('img.leaflet-tile').first()).toBeVisible()
    await expect(picture).toContainText('West Palm Beach, FL')
    await expect(picture).toContainText(/\d+ medical providers within 25 mi/)

    await picture.getByText('Body shop', { exact: true }).click()
    await expect(picture).toContainText(/\d+ body shops within 25 mi/)
    await picture.getByText('Work', { exact: true }).click()
    await expect(picture).toContainText('Boynton Beach, FL')

    // Closer in, the numbered pins appear; picking one puts its distance in the card.
    const pin = picture.locator('.leaflet-marker-icon').filter({ hasText: /^2$/ })
    await expect(pin).toBeVisible({ timeout: 10_000 })
    await pin.click()
    await expect(picture).toContainText(/Collision repair|Independent shop/)
    await expect(picture).toContainText(/\d+\.\d mi/)

    // Back to the whole state, then a click in central Florida moves the client there.
    await picture.getByText('All Florida', { exact: true }).click()
    await expect(picture.getByText('All Florida', { exact: true })).toBeHidden()
    const box = (await map.boundingBox())!
    await page.mouse.click(box.x + box.width * 0.62, box.y + box.height * 0.45)
    await expect(picture).not.toContainText('Boynton Beach, FL')
    await expect(picture.getByText('All Florida', { exact: true })).toBeVisible()

    // These are real practices: "Request" goes to the attorney login, never a pretend "Sent".
    await picture.getByText('Request', { exact: true }).click()
    await expect(page).toHaveURL(/\/professionals\/login/)
    expect(errors).toEqual([])
  })

  test('the home map shows no contact details for anyone on it', async ({ request }) => {
    const res = await request.get('/api/public/hero-map')
    expect(res.ok()).toBe(true)
    const text = await res.text()
    expect(text).not.toMatch(/\(?\d{3}\)?[ .-]?\d{3}-\d{4}/)
    expect(text).not.toContain('http')
    expect(text).not.toContain('@')
  })

  test('For Attorneys: each of the four steps shows its moment on the map', async ({ page }) => {
    await page.goto('/for-attorneys')
    const steps = page.getByRole('list').filter({ has: page.getByRole('button', { name: /Compare and choose/ }) })
    const map = page.locator('section[aria-labelledby="search-title"] div[aria-hidden="true"]').filter({ hasText: 'Medical' }).first()
    await expect(steps.getByRole('button')).toHaveCount(4)
    await expect(steps.getByRole('button', { name: /Enter your client's address/ })).toHaveAttribute('aria-current', 'step')
    await expect(map).toContainText("Searching around your client's home")

    await steps.getByRole('button', { name: /See providers on the map/ }).click()
    await expect(map).toContainText('5 medical providers nearby')
    await steps.getByRole('button', { name: /Compare and choose/ }).click()
    await expect(map).toContainText('Credentials reviewed')
    await steps.getByRole('button', { name: /Send a request and track it/ }).click()
    await expect(steps.getByRole('button', { name: /Send a request and track it/ })).toHaveAttribute('aria-current', 'step')
    await expect(map).toContainText('Request sent to')
    await expect(map).toContainText('Final MMI')
  })

  test('For Providers shows White Sands as the example listing, with everything it offers', async ({ page }) => {
    await page.goto('/for-providers')
    const listing = page.getByRole('article', { name: /Example listing: White Sands Physical and Aquatic Therapies/ })
    await expect(listing.getByRole('heading', { name: 'White Sands Physical and Aquatic Therapies' })).toBeVisible()
    await expect(listing).toContainText('Sarasota, Sarasota County')
    // What the client named on 2026-12-08, plus the rest of the clinic's own list.
    for (const item of [
      'Bilingual: English and Spanish',
      'Transportation provided',
      'PIP and LOP accepted',
      'Chiropractic',
      'Physical therapy',
      'Aquatic therapy (hydrotherapy)',
      'Medical evaluations',
      'Orthopedic and neurological specialists',
      'Pain management',
      'IV infusion therapy',
      'EMG testing',
      'Spinal decompression',
      'Shock wave (ESWT)',
      'Telehealth',
    ]) {
      await expect(listing.getByText(item, { exact: true }), item).toBeVisible()
    }
    await expect(listing.getByRole('listitem')).toHaveCount(23)
    // The generic sample and its unverified badges are gone from the page.
    await expect(page.getByText('Orthopedic & spine clinic')).toHaveCount(0)
    await expect(page.getByText('12 years PI experience')).toHaveCount(0)
  })

  test('old lawyer links still land, and the sitemap lists the new pages', async ({ page, request }) => {
    await page.goto('/directory?area=Personal%20Injury')
    await expect(page).toHaveURL(/\/directory\/attorneys\?area=Personal(%20|\+)Injury/)
    const xml = await (await request.get('/sitemap.xml')).text()
    for (const path of ['/for-attorneys', '/for-providers', '/directory', '/directory/attorneys', '/directory/experts', '/body-shops']) {
      expect(xml, path).toContain(`${path}</loc>`)
    }
  })
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the menu panel reaches every page, Directory included', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    const mobile = page.getByRole('navigation', { name: 'Mobile' })
    await mobile.getByRole('link', { name: 'For Providers' }).click()
    await expect(page).toHaveURL(/\/for-providers$/)

    await page.getByRole('button', { name: 'Open menu' }).click()
    await mobile.getByRole('button', { name: 'Directory' }).click()
    await mobile.getByRole('link', { name: 'Nurse Record Reviewers' }).click()
    await expect(page).toHaveURL(/\/directory\/nurse-reviewers$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Nurse Record Reviewers Directory' })).toBeVisible()

    // Escape closes the panel.
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  })

  test('"Use my current location" searches around the phone', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'])
    await context.setGeolocation({ latitude: 28.5383, longitude: -81.3792 }) // Orlando
    await page.goto('/directory')
    await page.getByRole('button', { name: 'Use my current location' }).click()
    await expect(page).toHaveURL(/near=%4028\.538|near=@28\.538/)
    await expect(page.getByRole('heading', { name: 'Attorneys near your location' })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('hub-result').first()).toContainText(/\d+\.\d mi away/)
  })

  test('the home page shows the portal picture between the copy and the buttons', async ({ page }) => {
    await page.goto('/')
    const picture = page.getByText('Client address or ZIP').first()
    await expect(picture).toBeVisible()
    const [pictureY, buttonY] = await Promise.all([
      picture.evaluate((el) => el.getBoundingClientRect().top),
      page.getByRole('main').getByRole('link', { name: 'Attorney Login' }).first().evaluate((el) => el.getBoundingClientRect().top),
    ])
    expect(pictureY).toBeLessThan(buttonY)
  })
})
