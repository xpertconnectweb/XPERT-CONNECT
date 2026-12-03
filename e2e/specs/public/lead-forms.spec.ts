import { test, expect } from '../../fixtures/factories'
import { createServiceClient } from '../../helpers/supabase-admin'
import { makeNamespace, resendTestAddress } from '../../helpers/namespace'

/**
 * The public forms that leave a `contacts` row: "Request access" on
 * /for-attorneys and "Apply to be listed" on /for-providers. They replaced
 * the home page's contact form with the attorney-portal redesign
 * (2026-12-03) and post to the same /api/contact.
 *
 * These write to the live project and mail INTERNAL_EMAIL: run the server
 * with INTERNAL_EMAIL=xpertconnect.web@gmail.com. Rows are namespaced and
 * swept by the teardown.
 */

test('a firm requests access to the attorney portal and admin sees the row', async ({ page }, testInfo) => {
  const ns = makeNamespace(testInfo)
  const name = `${ns}visitor`
  const email = resendTestAddress()
  const phone = '5615550199'

  await page.goto('/for-attorneys#request-access')
  const form = page.locator('#request-access form')
  await form.getByLabel('Firm name').fill(`${ns}Firm`)
  await form.getByLabel('Your name').fill(name)
  await form.getByLabel('Role').selectOption('Paralegal / case manager')
  await form.getByLabel('Email').fill(email)
  await form.getByLabel('Phone').fill(phone)
  await form.getByLabel(/Office city/).fill('Tampa')
  await form.getByRole('button', { name: 'Request access' }).click()

  await expect(page.getByText('Thank you. Your request is in.')).toBeVisible({ timeout: 15_000 })

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('contacts')
    .select('id, name, email, phone, service, message')
    .eq('email', email)
    .single()
  expect(error).toBeNull()
  expect(data?.name).toBe(name)
  expect(data?.phone).toBe(phone)
  expect(data?.service).toBe('Attorney portal access')
  expect(data?.message).toContain(`Firm name: ${ns}Firm`)
  expect(data?.message).toContain('Role: Paralegal / case manager')
})

test('a too-short phone is refused and nothing is saved', async ({ page }, testInfo) => {
  const ns = makeNamespace(testInfo)
  const email = `${ns}short@e2e.test`

  await page.goto('/for-providers#apply')
  const form = page.locator('#apply form')
  await form.getByLabel('Practice or business name').fill(`${ns}Practice`)
  await form.getByLabel('Your name').fill(`${ns}short-phone`)
  await form.getByLabel('Category').selectOption('Expert')
  await form.getByLabel('Specialty').fill('Accident reconstruction')
  await form.getByLabel('Email').fill(email)
  await form.getByLabel('Phone').fill('123')
  await form.getByLabel('City').fill('Orlando')
  await form.getByLabel('Personal injury experience').selectOption('2 to 5 years')
  await form.getByRole('button', { name: 'Start your application' }).click()

  await expect(form.getByRole('alert')).toContainText(/phone/i, { timeout: 10_000 })
  const supabase = createServiceClient()
  const { data } = await supabase.from('contacts').select('id').eq('email', email)
  expect(data ?? []).toHaveLength(0)
})
