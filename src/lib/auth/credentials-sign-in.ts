import { getCsrfToken, signIn } from 'next-auth/react'

type SignInResult = Awaited<ReturnType<typeof signIn>>

/**
 * NextAuth rejected the POST because the CSRF token did not match the
 * cookie — it answers with a redirect to `signin?csrf=true` rather than
 * an error, so it is indistinguishable from a bad password unless you
 * look at the URL.
 *
 * It happens when two requests mint a token before either cookie has
 * been stored. Measured on a fresh browser: two concurrent
 * `GET /api/auth/session` calls set two different tokens 23 ms apart,
 * `GET /api/auth/csrf` returned the first, and the POST carried a token
 * the cookie no longer held. Both `/session` calls come from
 * `SessionProvider`, which React StrictMode mounts twice in dev — but
 * the same window exists wherever a visitor arrives with no NextAuth
 * cookie and submits before the handshake settles, which a password
 * manager can do comfortably.
 *
 * Telling that person their password is wrong is the worst available
 * answer: it is not, and retyping it cannot help.
 */
export function isCsrfMismatch(result: SignInResult): boolean {
  return (
    typeof result?.url === 'string' &&
    /\/api\/auth\/signin\b/.test(result.url) &&
    /[?&]csrf=true\b/.test(result.url)
  )
}

export type CredentialsSignInOutcome = { ok: true } | { ok: false; error: string }

/**
 * Signs in with username and password, without redirecting.
 *
 * Shared by the portal's login page and the login card on /for-attorneys,
 * so both handle the CSRF race and NextAuth's error shapes the same way.
 * On success the caller navigates to `/professionals`, which routes each
 * role to its landing page.
 */
export async function credentialsSignIn(username: string, password: string): Promise<CredentialsSignInOutcome> {
  const attempt = () => signIn('credentials', { username, password, redirect: false })

  let result: SignInResult
  try {
    result = await attempt()

    /**
     * A CSRF mismatch is a handshake problem, not a credentials
     * problem, and it is fixed by asking again rather than by the
     * user doing anything differently. `getCsrfToken()` settles the
     * cookie — by now the requests that were racing at mount have
     * finished — and the second attempt carries the token that
     * matches it.
     *
     * Once. If it fails twice it is not this race, and pretending
     * otherwise would spin on a genuinely broken deployment.
     */
    if (isCsrfMismatch(result)) {
      await getCsrfToken()
      result = await attempt()
    }
  } catch {
    return { ok: false, error: 'Sign-in failed. Please try again.' }
  }

  // NextAuth returns ok=false on credential failures even when `error` is
  // null (the body's `url` carries the error redirect target instead of
  // setting `error`). Gate on `ok` and the redirect URL — a CSRF mismatch
  // can return ok=true but redirect to /api/auth/signin?csrf=true rather
  // than the real callback.
  const looksLikeError =
    !result?.ok ||
    !!result.error ||
    (typeof result.url === 'string' && /\/api\/auth\/(error|signin)\b/.test(result.url))
  if (looksLikeError) {
    // Still distinguish the two, so a retry that did not help says
    // something a person can act on instead of blaming their password.
    return {
      ok: false,
      error: isCsrfMismatch(result)
        ? 'Your session expired before sign-in completed. Please try again.'
        : 'Invalid username or password',
    }
  }
  return { ok: true }
}

/**
 * Full-page navigation so the next-auth.session-token cookie is sent on
 * the GET. /professionals (a server component) resolves the role via
 * getServerSession() and redirects: admin → /admin/dashboard,
 * lawyer → /professionals/map, referrer → /professionals/refer,
 * partner → /partners/map, clinic → renders dashboard in place.
 *
 * window.location.assign over router.push avoids the client-side
 * getSession() race where the freshly-set session-token cookie wasn't
 * always visible to /api/auth/session before role-routing fired.
 */
export function goToPortal() {
  window.location.assign(portalDestination(window.location.search))
}

/**
 * Where to land after signing in: the portal page the visitor was sent here
 * from, or `/professionals`.
 *
 * The emails about reports and messages link to one case. The middleware puts
 * that address in `callbackUrl`, and without this it was dropped, so the
 * attorney landed on the map with no idea which case the email meant.
 *
 * Only a path inside the portal is honoured. Anything else (another site,
 * `//evil.com`, the login itself) falls back, or a crafted login link could
 * send people elsewhere right after they typed their password.
 */
export function portalDestination(search: string): string {
  const target = new URLSearchParams(search).get('callbackUrl') ?? ''
  if (!/^\/professionals\/[\w-]+(\/[\w-]+)*(\?[\w=&%.-]*)?$/.test(target)) return '/professionals'
  return target.startsWith('/professionals/login') ? '/professionals' : target
}
