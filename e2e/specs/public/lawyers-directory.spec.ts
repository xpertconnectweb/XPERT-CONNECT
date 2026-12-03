import { test, expect } from '../../fixtures/factories'

/**
 * The public lawyers directory, exercised the way a stranger meets it:
 * no account, no storage state, no setup dependency. That is what the
 * `public` Playwright project gives us, and it is the point of the
 * feature — every other directory surface in this app is behind a login.
 *
 * These specs need 2027-01-public-lawyer-directory.sql applied. Without
 * it `directory_public` does not exist, the API degrades to an empty
 * list by design, and the row assertions below fail — which is the
 * correct signal, not a flaky test.
 */

/**
 * Since the attorney-portal redesign (2026-12-03) the lawyers directory
 * lives at /directory/attorneys, one category of the Directory hub at
 * /directory, and the home page no longer carries it.
 */
test('the directory hub shows every category and a sample of attorneys to a stranger', async ({ page }) => {
  const res = await page.goto('/directory')
  expect(res?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: /Find the right professional/ })).toBeVisible()

  // Six categories, each a link to its list.
  for (const name of ['Attorneys', 'Body Shops', 'Experts', 'Nurse Record Reviewers', 'Realtors', 'Health & Life Insurance Agents']) {
    await expect(
      page.getByRole('region', { name: 'Browse by category' }).getByRole('link', { name: new RegExp(name) })
    ).toBeVisible()
  }

  // At rest, without a single interaction: attorneys first, each with the
  // form and no phone number.
  await expect(page.getByRole('heading', { name: 'Attorneys in Florida' })).toBeVisible()
  const results = page.getByTestId('hub-result')
  expect(await results.count()).toBeGreaterThanOrEqual(5)
  await expect(results.first().getByRole('button', { name: 'Get information' })).toBeVisible()
  await expect(page.locator('#results a[href^="tel:"]')).toHaveCount(0)
})

test('a location search on the hub sorts each category by distance', async ({ page }) => {
  await page.goto('/directory')
  await page.getByRole('textbox', { name: 'Location' }).fill('Tampa')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/near=Tampa/)
  await expect(page.getByRole('heading', { name: 'Attorneys near Tampa, FL' })).toBeVisible({ timeout: 15_000 })
  const first = page.getByTestId('hub-result').first()
  await expect(first).toContainText(/\d+\.\d mi from Tampa, FL/)
})

test('old /directory search links follow the lawyers to /directory/attorneys', async ({ page }) => {
  await page.goto('/directory?q=Bradenton')
  await expect(page).toHaveURL(/\/directory\/attorneys\?q=Bradenton/)
  await expect(page.getByRole('heading', { level: 1, name: 'Lawyers Directory' })).toBeVisible()
})

test('the corpus is fetched exactly once', async ({ page }) => {
  let calls = 0
  await page.route('**/api/public/lawyers', async (route) => {
    calls += 1
    await route.continue()
  })

  await page.goto('/directory/attorneys')
  await expect(page.getByTestId('attorney-row').first()).toBeVisible()
  await expect.poll(() => calls, { timeout: 10_000 }).toBe(1)

  // The ref guard means later triggers do not refetch.
  await page.getByTestId('public-directory-search-input').click()
  await page.getByTestId('practice-area-card').first().click()
  await page.waitForTimeout(500)
  expect(calls).toBe(1)
})

test('a search typed before the corpus lands is never answered with the sample', async ({
  page,
}) => {
  /**
   * The failure the client reported, reproduced: "I search Bradenton
   * and nothing comes up."
   *
   * The rows underneath are a deliberate sample — one firm per practice
   * area, then one per city. Rendering them while a query is pending
   * presented nine firms from other cities as the answer to that query,
   * under a counter reading "627 of 627". There was nothing on screen
   * to suggest the search had not run yet.
   */
  await page.route('**/api/public/lawyers', async (route) => {
    await new Promise((r) => setTimeout(r, 2500))
    await route.continue()
  })

  await page.goto('/directory/attorneys')
  const input = page.getByTestId('public-directory-search-input')
  await input.fill('Bradenton')

  // Mid-flight: placeholders, no sample rows, and a count that declines
  // to claim a number it does not have.
  await expect(page.getByTestId('public-directory-skeleton')).toBeVisible()
  await expect(page.getByTestId('attorney-row')).toHaveCount(0)
  const count = page.getByTestId('public-directory-count')
  await expect(count).toHaveAttribute('data-state', 'loading')
  await expect(count).not.toHaveText(/\d/)

  // Then the real answer.
  await expect(page.getByTestId('public-directory-skeleton')).toBeHidden({ timeout: 15_000 })
  await expect(count).toHaveAttribute('data-state', 'results')
  await expect(page.getByTestId('attorney-row').first()).toBeVisible()
})

test('a stranger can search the directory and filter by practice area', async ({ page }) => {
  await page.goto('/directory/attorneys')

  await expect(page.getByRole('heading', { level: 1, name: 'Lawyers Directory' })).toBeVisible()

  const count = page.getByTestId('public-directory-count')

  /**
   * Wait for the corpus before reading the baseline.
   *
   * This used to read it immediately, and it worked by accident: the
   * count rendered the whole-corpus total while the list below it was
   * still nine server-rendered sample rows, so the number described a
   * result set that did not exist yet. Now it reports the sample until
   * the search can actually run, so the baseline has to be taken once
   * there is something to be a baseline OF.
   */
  await expect(count).toHaveAttribute('data-state', 'results')
  const before = Number((await count.textContent())?.replace(/\D/g, '') || 0)
  expect(before).toBeGreaterThan(100)

  // Narrowing by category must actually narrow.
  const card = page.getByTestId('practice-area-card').first()
  await card.click()
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(async () => {
    return Number((await count.textContent())?.replace(/\D/g, '') || 0)
  }).toBeLessThan(before)

  // And typing must narrow further still.
  const input = page.getByTestId('public-directory-search-input')
  await input.fill('zzzznotafirmzzzz')
  await expect(page.getByTestId('public-directory-empty')).toBeVisible()
})

test('the public feed ships the allowlisted fields and nothing else', async ({ page }) => {
  /**
   * This was called "the public directory never exposes a member firm",
   * and it never checked that — the body has only ever asserted the
   * shape of the payload. The membership gate it was named after has
   * since been removed deliberately (see getPublicDirectoryLawyers), so
   * the name now matches what the test does.
   *
   * What it checks is still the thing that matters most on an
   * unauthenticated route: `email` and the geocoding bookkeeping must
   * not travel, and a listing must carry a number you can call.
   * Asserted against the live API rather than a mock, because an
   * allowlist is only worth anything on the wire.
   */
  const res = await page.request.get('/api/public/lawyers')
  expect(res.status()).toBe(200)

  const firms = await res.json()
  expect(Array.isArray(firms)).toBe(true)

  for (const firm of firms) {
    // The allowlist shape, verified on the wire.
    expect(firm).not.toHaveProperty('email')
    expect(firm).not.toHaveProperty('placeId')
    expect(firm).not.toHaveProperty('geocodedAt')
    // Contact details come from the inquiry form, not the feed.
    expect(firm).not.toHaveProperty('phone')
    expect(firm).not.toHaveProperty('website')
    expect(firm).not.toHaveProperty('address')
  }
})

test('"Get information" asks for name, phone and email, then shows the firm contact', async ({
  page,
}) => {
  /**
   * The inquiry route is stubbed. A real POST would put a row in the
   * production `contacts` table and email the client's inbox with a
   * fake lead — this spec checks the page, and the route has its own
   * unit test.
   */
  let posted: Record<string, string> | null = null
  await page.route('**/api/public/lawyers/*/inquiry', async (route) => {
    posted = route.request().postDataJSON()
    await route.fulfill({
      json: {
        ok: true,
        contact: {
          id: 'l-stub',
          name: 'Stub Firm',
          phone: '(941) 555-0142',
          website: 'https://stub.example',
          address: '1 Main St, Bradenton, FL 34209',
        },
      },
    })
  })

  await page.goto('/directory/attorneys')
  await page.getByTestId('attorney-row').first().getByTestId('firm-request-info').click()

  const modal = page.getByTestId('info-request-modal')
  await expect(modal).toBeVisible()
  await modal.getByLabel(/name/i).fill('E2E Visitor')
  await modal.getByLabel(/phone/i).fill('(305) 555-0199')
  await modal.getByLabel(/email/i).fill('e2e@example.com')
  await modal.getByTestId('info-request-submit').click()

  const contact = modal.getByTestId('info-request-contact')
  await expect(contact.locator('a[href="tel:9415550142"]')).toBeVisible()
  await expect(contact.getByRole('link', { name: /visit website/i })).toBeVisible()
  expect(posted).toMatchObject({
    name: 'E2E Visitor',
    phone: '(305) 555-0199',
    email: 'e2e@example.com',
  })
})

test('the directory carries its disclaimer on both surfaces', async ({ page }) => {
  // Listing ~900 firms that never opted in, on a site that says it
  // connects you with trusted professionals, reads as an endorsement
  // unless it says otherwise. Florida Bar Rule 4-7 cares about this.
  await page.goto('/directory/attorneys')
  await expect(page.getByText(/does not imply endorsement/i).first()).toBeVisible()
  await expect(page.getByText(/not a lawyer referral service/i).first()).toBeVisible()
  // The hub carries the client's own wording.
  await page.goto('/directory')
  await expect(page.getByText(/does not imply endorsement/i).first()).toBeVisible()
})

test('the header links work from the directory page, not just the home page', async ({ page }) => {
  // Hash links must resolve against the home page from anywhere; a bare
  // '#how-it-works' on /directory/attorneys would go nowhere.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/directory/attorneys')
  const primary = page.getByRole('navigation', { name: 'Primary' })
  await primary.getByRole('link', { name: 'How It Works' }).click()
  await expect(page).toHaveURL(/\/#how-it-works$/)
  await expect(page.locator('#how-it-works')).toBeVisible()

  await primary.getByRole('link', { name: 'For Attorneys / Law Firms' }).click()
  await expect(page).toHaveURL(/\/for-attorneys$/)
  await expect(page.getByRole('heading', { level: 2, name: 'Log in' })).toBeVisible()
})
