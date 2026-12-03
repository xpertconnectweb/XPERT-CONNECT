import { test, expect, type Page, type APIRequestContext } from '@playwright/test'

/**
 * The public Body Shops Directory, the way a stranger meets it: no account,
 * no storage state. Its data is a file shipped with the build
 * (src/data/body-shops.json), so unlike the lawyers specs nothing here
 * depends on the database.
 *
 * Counts are never hard-coded. They are read from the public feed, so a
 * refresh of the data does not break the suite.
 */

interface Listing {
  id: string
  name: string
  kind: string
  city: string
  county: string
  state: 'FL' | 'MN'
  zipCode: string
}

async function feed(request: APIRequestContext): Promise<Listing[]> {
  const res = await request.get('/api/public/body-shops')
  expect(res.ok()).toBe(true)
  return res.json()
}

const count = (page: Page) => page.getByTestId('body-shop-count')

/** On /body-shops the corpus loads on mount; wait until the count describes it. */
async function openFullPage(page: Page, path = '/body-shops') {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1, name: 'Body Shops Directory' })).toBeVisible()
  await expect(count(page)).toHaveAttribute('data-state', 'results', { timeout: 15_000 })
}

/**
 * Since the attorney-portal redesign (2026-12-03) the home page no longer
 * carries the directory blocks: the body shops are a category of the
 * Directory hub, and /body-shops is their list.
 */
test('the directory hub lists Body Shops with its live count and a sample', async ({ page, request }) => {
  const all = await feed(request)
  const res = await page.goto('/directory')
  expect(res?.status()).toBe(200)

  const card = page.getByRole('link', { name: /Body Shops/ }).filter({ hasText: 'Browse' })
  await expect(card).toContainText(`${all.length.toLocaleString('en-US')} shops`)

  await page.getByRole('button', { name: /^Body Shops/ }).click()
  await expect(page.getByRole('heading', { name: 'Body Shops in Florida' })).toBeVisible()
  const results = page.getByTestId('hub-result')
  await expect(results).toHaveCount(6)
  await expect(results.first().getByRole('button', { name: 'Get information' })).toBeVisible()
  await expect(page.locator('#results a[href^="tel:"]')).toHaveCount(0)
})

test('the public feed ships name and place only, from both states', async ({ request }) => {
  const res = await request.get('/api/public/body-shops')
  const text = await res.text()
  const shops = JSON.parse(text) as Record<string, unknown>[]

  expect(shops.length).toBeGreaterThan(1000)
  for (const shop of shops) {
    expect(Object.keys(shop).sort()).toEqual(
      ['city', 'county', 'id', 'kind', 'name', 'state', 'zipCode'].sort()
    )
  }
  expect(new Set(shops.map((s) => s.state))).toEqual(new Set(['FL', 'MN']))
  // No phone number anywhere in the payload, in any field.
  expect(text).not.toMatch(/\(\d{3}\) \d{3}-\d{4}/)
  expect(text).not.toMatch(/https?:\/\//)
})

test('a visitor narrows by state, county, kind and text, and the URL follows', async ({
  page,
  request,
}) => {
  const all = await feed(request)
  const mn = all.filter((s) => s.state === 'MN')
  const hennepin = mn.filter((s) => s.county === 'Hennepin')

  await openFullPage(page)
  await expect(count(page)).toHaveText(all.length.toLocaleString('en-US'))

  await page.getByRole('radio', { name: /^Minnesota/ }).click()
  await expect(count(page)).toHaveText(mn.length.toLocaleString('en-US'))
  await expect(page).toHaveURL(/state=MN/)

  await page.getByTestId('body-shop-county').selectOption({ label: 'Hennepin County' })
  await expect(count(page)).toHaveText(String(hennepin.length))
  await expect(page).toHaveURL(/county=Hennepin/)
  const rows = page.getByTestId('body-shop-row')
  const shown = await rows.count()
  expect(shown).toBeGreaterThan(0)
  for (let i = 0; i < Math.min(shown, 10); i++) {
    await expect(rows.nth(i)).toContainText(', MN')
    await expect(rows.nth(i)).toContainText('Hennepin County')
  }

  // A kind card counts what is in scope, and filters to it.
  const independents = hennepin.filter((s) => s.kind === 'Independent').length
  const card = page.getByTestId('practice-area-card').filter({ hasText: 'Independent' })
  await expect(card).toContainText(`${independents} shop`)
  await card.click()
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await expect(count(page)).toHaveText(String(independents))

  // Text search inside the filters.
  await page.getByTestId('practice-area-card').filter({ hasText: 'Independent' }).click()
  await page.getByTestId('body-shop-search-input').fill('caliber')
  await expect(page).toHaveURL(/q=caliber/)
  const caliberRows = page.getByTestId('body-shop-row')
  await expect(caliberRows.first()).toContainText(/caliber/i)

  // Clearing everything returns the whole directory.
  await page.getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(count(page)).toHaveText(all.length.toLocaleString('en-US'))
})

test('a shared link opens on the search it describes', async ({ page, request }) => {
  const all = await feed(request)
  const flMaaco = all.filter((s) => s.state === 'FL' && s.kind === 'Maaco')
  expect(flMaaco.length).toBeGreaterThan(0)

  await openFullPage(page, '/body-shops?state=FL&area=Maaco')
  await expect(count(page)).toHaveText(String(flMaaco.length))
  await expect(page.getByRole('radio', { name: /^Florida/ })).toHaveAttribute('aria-checked', 'true')
  await expect(
    page.getByTestId('practice-area-card').filter({ hasText: 'Maaco' })
  ).toHaveAttribute('aria-pressed', 'true')
})

test('"Get information" asks for name, phone and email, then shows the shop contact', async ({
  page,
}) => {
  let posted: Record<string, string> | null = null
  let postedUrl = ''
  await page.route('**/api/public/body-shops/*/inquiry', async (route) => {
    posted = route.request().postDataJSON()
    postedUrl = route.request().url()
    await route.fulfill({
      json: {
        ok: true,
        contact: {
          id: 'stub',
          name: 'Stub Body Shop',
          phone: '(612) 555-0142',
          website: 'https://stub.example',
          address: '1 Main St, Minneapolis, MN 55401',
        },
      },
    })
  })

  await openFullPage(page)
  const row = page.getByTestId('body-shop-row').first()
  const name = (await row.locator('p').first().textContent())?.trim() ?? ''
  await row.getByTestId('firm-request-info').click()

  const modal = page.getByTestId('info-request-modal')
  await expect(modal).toBeVisible()
  await expect(modal).toContainText(name)
  await expect(modal).toContainText('this shop’s contact information')
  await modal.getByLabel(/name/i).fill('E2E Visitor')
  await modal.getByLabel(/phone/i).fill('(305) 555-0199')
  await modal.getByLabel(/email/i).fill('visitor@e2e.test')
  await modal.getByTestId('info-request-submit').click()

  const contact = page.getByTestId('info-request-contact')
  await expect(contact).toBeVisible()
  await expect(contact.locator('a[href^="tel:"]')).toContainText('(612) 555-0142')
  await expect(contact.getByRole('link', { name: /visit website/i })).toBeVisible()
  expect(postedUrl).toMatch(/\/api\/public\/body-shops\/[^/]+\/inquiry$/)
  expect(posted).toMatchObject({ name: 'E2E Visitor', phone: '(305) 555-0199', email: 'visitor@e2e.test' })
})

test('the directory carries its disclaimer', async ({ page }) => {
  for (const path of ['/body-shops']) {
    await page.goto(path)
    // The removal link is the body shops' own, not the lawyers' one.
    const removal = page.locator('a[href*="Body%20Shops%20Directory%20listing%20correction"]')
    await expect(removal).toHaveCount(1)
    await expect(removal).toHaveText('Report an error or request removal')
    await expect(
      page.getByText(/any relationship between the shop and Xpert Connect/)
    ).toBeVisible()
  }
})

test('the header reaches the directory, on desktop and from the menu', async ({ page }) => {
  // Desktop: Directory is a menu of the six categories.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const primary = page.getByRole('navigation', { name: 'Primary' })
  await primary.getByRole('button', { name: 'Directory' }).click()
  await primary.getByRole('link', { name: 'Body Shops' }).click()
  await expect(page).toHaveURL(/\/body-shops$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Body Shops Directory' })).toBeVisible()

  // Below 1024px the nav folds into the menu panel, which carries the same list.
  await page.setViewportSize({ width: 800, height: 900 })
  await page.goto('/directory/attorneys')
  await expect(primary).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  const mobile = page.getByRole('navigation', { name: 'Mobile' })
  await mobile.getByRole('button', { name: 'Directory' }).click()
  await mobile.getByRole('link', { name: 'Body Shops' }).click()
  await expect(page).toHaveURL(/\/body-shops$/)
})

test('the header is solid at the top of a directory list, not white on white', async ({ page }) => {
  for (const path of ['/body-shops', '/directory/attorneys', '/directory/experts']) {
    await page.goto(path)
    const bg = await page.locator('header').evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bg, path).toBe('rgb(255, 255, 255)')
  }
  // The pages that open on a navy hero keep the transparent header.
  for (const path of ['/', '/directory', '/for-attorneys', '/for-providers']) {
    await page.goto(path)
    const bg = await page.locator('header').evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bg, path).toBe('rgba(0, 0, 0, 0)')
  }
})

test('the featured shop leads every Florida list, labelled and not counted', async ({
  page,
  request,
}) => {
  const FEATURED = 'Prestige Creations by JA'
  const rows = page.getByTestId('body-shop-row')

  // First of the Body Shops sample on the directory hub, labelled.
  await page.goto('/directory')
  await page.getByRole('button', { name: /^Body Shops/ }).click()
  const hubFirst = page.getByTestId('hub-result').first()
  await expect(hubFirst).toContainText(FEATURED)
  await expect(hubFirst).toContainText('Featured')

  // First of the whole directory, with only one label on the page.
  await openFullPage(page)
  await expect(rows.first()).toContainText(FEATURED)
  await expect(page.getByTestId('firm-featured-badge')).toHaveCount(1)

  // A Florida search it does not match: shown above the matches, and the
  // count still counts only the matches.
  const all = await feed(request)
  const flMaaco = all.filter((s) => s.state === 'FL' && s.kind === 'Maaco')
  await openFullPage(page, '/body-shops?state=FL&area=Maaco')
  await expect(count(page)).toHaveText(String(flMaaco.length))
  await expect(rows.first()).toContainText(FEATURED)
  await expect(rows.nth(1)).toContainText('Maaco')
  await expect(rows.nth(1).getByTestId('firm-featured-badge')).toHaveCount(0)

  // Minnesota-only results never carry it.
  await openFullPage(page, '/body-shops?state=MN')
  await expect(rows.first()).not.toContainText(FEATURED)
  await expect(page.getByTestId('firm-featured-badge')).toHaveCount(0)
  await openFullPage(page, '/body-shops?q=Minneapolis')
  await expect(rows.first()).toContainText(', MN')
  await expect(page.getByTestId('firm-featured-badge')).toHaveCount(0)
})
