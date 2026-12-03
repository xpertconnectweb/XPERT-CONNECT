'use client'

import { useState, useEffect, useRef, useCallback, useId } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { Phone, Menu, X, ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { display } from '@/lib/fonts'
import {
  ATTORNEY_LOGIN,
  DIRECTORY_CATEGORIES,
  DIRECTORY_DISCLAIMER,
  DIRECTORY_NAV,
  PHONE,
  PRIMARY_NAV,
} from '@/lib/site-nav'

/**
 * Pages that open on a dark navy hero, where the header starts transparent
 * with white text. Everywhere else (the directory lists, /privacy…) opens
 * on a light background, where a transparent header was white on
 * near-white and could not be seen until the visitor scrolled.
 */
const DARK_HERO_PATHS = new Set(['/', '/for-attorneys', '/for-providers', '/directory'])

function isActive(pathname: string, href: string): boolean {
  if (href.startsWith('/#')) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Header() {
  const pathname = usePathname()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const solid = isScrolled || !DARK_HERO_PATHS.has(pathname)
  /**
   * The home page opens with an announcement bar above the nav row, after
   * the reference the client sent on 2026-12-01 ("Now also serving …").
   * It folds away once the visitor scrolls, so the solid header stays slim.
   */
  const showAnnouncement = pathname === '/' && !isScrolled
  const ticking = useRef(false)

  const handleScroll = useCallback(() => {
    if (!ticking.current) {
      requestAnimationFrame(() => {
        setIsScrolled(window.scrollY > 50)
        ticking.current = false
      })
      ticking.current = true
    }
  }, [])

  useEffect(() => {
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  // A route change closes the mobile panel (links inside it navigate).
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!isMobileMenuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false)
    }
    // The panel covers the page; the page behind it must not scroll.
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [isMobileMenuOpen])

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
        solid ? 'bg-white shadow-lg shadow-black/5' : 'bg-transparent'
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy"
      >
        Skip to content
      </a>
      {pathname === '/' && (
        <div
          className={cn(
            'overflow-hidden bg-[#0a1322] transition-all duration-500',
            showAnnouncement ? 'max-h-9 border-b border-white/10 opacity-100' : 'max-h-0 opacity-0'
          )}
          aria-hidden={!showAnnouncement}
        >
          <p className="flex h-9 items-center justify-center px-4 text-[13px] font-medium text-white/85">
            Now also serving&nbsp;<span className="font-semibold text-gold-light">Minnesota</span>
          </p>
        </div>
      )}
      <div className="container mx-auto px-4">
        <div className="grid h-20 items-center grid-cols-[auto_1fr_auto] lg:h-24">
          <Link
            href="/"
            className="relative z-10 flex items-center justify-self-start"
            aria-label="Xpert Connect, home"
          >
            <Image
              src="/images/logo.png"
              alt="Xpert Connect"
              width={512}
              height={512}
              className={cn('h-10 w-auto transition-all duration-300 lg:h-12', !solid && 'brightness-0 invert')}
              priority
            />
          </Link>

          <nav className="hidden justify-self-center lg:block" aria-label="Primary">
            <ul className="flex items-center justify-center gap-1">
              {PRIMARY_NAV.map((link) => (
                <li key={link.href}>
                  <NavItem href={link.href} label={link.label} solid={solid} active={isActive(pathname, link.href)} />
                </li>
              ))}
              <li>
                <DirectoryMenu solid={solid} active={isActive(pathname, DIRECTORY_NAV.href) || pathname === '/body-shops'} />
              </li>
            </ul>
          </nav>

          <div className="flex items-center justify-self-end gap-2 xl:gap-4">
            <a
              href={PHONE.href}
              className={cn(
                'hidden items-center gap-2 font-heading text-[13px] font-semibold transition-colors xl:flex',
                solid ? 'text-navy hover:text-gold-dark' : 'text-white/85 hover:text-white'
              )}
            >
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {PHONE.label}
            </a>
            <Link
              href={ATTORNEY_LOGIN.href}
              className="hidden h-11 items-center whitespace-nowrap rounded-[3px] bg-gold px-5 font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-navy-dark shadow-lg shadow-black/10 transition-colors hover:bg-gold-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2 md:inline-flex"
            >
              {ATTORNEY_LOGIN.label}
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-lg transition-colors lg:hidden',
                solid ? 'text-navy' : 'text-white'
              )}
              aria-label="Open menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      <MobileMenu open={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} pathname={pathname} />
    </header>
  )
}

/* ------------------------------------------------------------------------ */

function NavItem({ href, label, solid, active }: { href: string; label: string; solid: boolean; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative block whitespace-nowrap px-3 py-2 font-heading text-sm font-semibold transition-colors xl:px-4',
        'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold after:transition-opacity xl:after:inset-x-4',
        active ? 'after:opacity-100' : 'after:opacity-0',
        solid
          ? active
            ? 'text-gold-dark'
            : 'text-gray-700 hover:text-gold-dark'
          : active
            ? 'text-gold-light'
            : 'text-white/90 hover:text-white'
      )}
    >
      {label}
    </Link>
  )
}

/**
 * "Directory ▾": a disclosure menu of the six categories.
 *
 * Opens on click (and on hover with a pointer), closes on Escape, on a
 * click outside and on leaving. A plain list of links rather than an ARIA
 * `menu`: these are navigation links, and a menu role would take away the
 * Tab key that keyboard users expect to move between them.
 */
function DirectoryMenu({ solid, active }: { solid: boolean; active: boolean }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  /**
   * With a mouse, hovering opens the panel before the click lands; that
   * click must not then close it. Set on a hover-open, consumed by the
   * next click.
   */
  const openedByHover = useRef(false)
  const pathname = usePathname()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse' || open) return
        openedByHover.current = true
        setOpen(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return
        openedByHover.current = false
        setOpen(false)
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (openedByHover.current) {
            openedByHover.current = false
            setOpen(true)
            return
          }
          setOpen((v) => !v)
        }}
        className={cn(
          'relative flex items-center gap-1 whitespace-nowrap px-3 py-2 font-heading text-sm font-semibold transition-colors xl:px-4',
          'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold after:transition-opacity xl:after:inset-x-4',
          active || open ? 'after:opacity-100' : 'after:opacity-0',
          solid
            ? active || open
              ? 'text-gold-dark'
              : 'text-gray-700 hover:text-gold-dark'
            : active || open
              ? 'text-gold-light'
              : 'text-white/90 hover:text-white'
        )}
      >
        {DIRECTORY_NAV.label}
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {/* pt-3 bridges the gap to the button, so hovering down into the
          panel does not count as leaving. */}
      <div
        id={panelId}
        className={cn(
          'absolute left-1/2 top-full z-20 w-[300px] -translate-x-1/2 pt-3 transition-all duration-200',
          open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
        )}
      >
        <div className="overflow-hidden rounded-xl bg-white shadow-2xl shadow-navy/20 ring-1 ring-black/5">
          <ul className="py-2">
            {DIRECTORY_CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link
                  href={c.href}
                  className="block px-5 py-2.5 font-heading text-sm font-semibold text-navy transition-colors hover:bg-gold/10 hover:text-gold-dark focus:bg-gold/10 focus:outline-none"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={DIRECTORY_NAV.href}
            className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-5 py-3 font-heading text-xs font-bold uppercase tracking-[0.14em] text-gold-dark transition-colors hover:text-navy"
          >
            Browse the directory
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * The phone menu: a full-height navy panel with the four tabs in the
 * display serif, as in the client's mobile artboard, and the login button
 * at the foot.
 */
function MobileMenu({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  const [directoryOpen, setDirectoryOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) closeRef.current?.focus()
    else setDirectoryOpen(false)
  }, [open])

  const rowClass = cn(
    display.className,
    'flex w-full items-center justify-between border-b border-white/10 py-4 text-left text-[1.45rem] leading-tight text-white transition-colors hover:text-gold-light'
  )

  return (
    <div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className={cn(
        'fixed inset-0 z-[70] flex flex-col bg-[radial-gradient(120%_80%_at_90%_0%,#26446f_0%,#16284a_50%,#0c1629_100%)] transition-all duration-300 lg:hidden',
        open ? 'visible opacity-100' : 'invisible opacity-0'
      )}
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-6">
        <Link href="/" onClick={onClose} aria-label="Xpert Connect, home">
          <Image src="/images/logo.png" alt="Xpert Connect" width={512} height={512} className="h-10 w-auto brightness-0 invert" />
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
          aria-label="Close menu"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6">
        <ul className="border-t border-white/10">
          {PRIMARY_NAV.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onClose}
                aria-current={isActive(pathname, link.href) ? 'page' : undefined}
                className={rowClass}
              >
                {link.label}
                <ChevronRight className="h-5 w-5 shrink-0 text-gold" aria-hidden />
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={rowClass}
              aria-expanded={directoryOpen}
              aria-controls="mobile-directory"
              onClick={() => setDirectoryOpen((v) => !v)}
            >
              {DIRECTORY_NAV.label}
              <ChevronRight
                className={cn('h-5 w-5 shrink-0 text-gold transition-transform', directoryOpen && 'rotate-90')}
                aria-hidden
              />
            </button>
            <ul id="mobile-directory" hidden={!directoryOpen} className="border-b border-white/10 py-2">
              {DIRECTORY_CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link
                    href={c.href}
                    onClick={onClose}
                    className="block py-2.5 pl-4 font-heading text-[15px] font-semibold text-white/80 transition-colors hover:text-gold-light"
                  >
                    {c.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={DIRECTORY_NAV.href}
                  onClick={onClose}
                  className="block py-2.5 pl-4 font-heading text-xs font-bold uppercase tracking-[0.14em] text-gold-light"
                >
                  Browse the directory
                </Link>
              </li>
            </ul>
          </li>
        </ul>
      </nav>

      <div className="shrink-0 space-y-4 px-6 pb-8 pt-4">
        <Link
          href={ATTORNEY_LOGIN.href}
          onClick={onClose}
          className="flex h-14 items-center justify-center rounded-[3px] bg-gold font-heading text-sm font-bold uppercase tracking-[0.14em] text-navy-dark shadow-lg shadow-black/20"
        >
          {ATTORNEY_LOGIN.label}
        </Link>
        <a
          href={PHONE.href}
          className="flex items-center justify-center gap-2 font-heading text-sm font-semibold text-white/85"
        >
          <Phone className="h-4 w-4 text-gold" aria-hidden />
          {PHONE.label}
        </a>
        <p className="text-center text-xs leading-relaxed text-white/55">{DIRECTORY_DISCLAIMER}</p>
      </div>
    </div>
  )
}
