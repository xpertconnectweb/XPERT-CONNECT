'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { Phone, Menu, X, UserCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const navLinks = [
  { href: '/directory', label: 'Lawyers Directory' },
  { href: '/body-shops', label: 'Body Shops' },
  { href: '/#about', label: 'About Us' },
  { href: '/#services', label: 'Services' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#benefits', label: 'Benefits' },
  { href: '/#contact', label: 'Contact' },
]

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false)
  /**
   * Transparent with white text only over the home page's dark hero.
   * Every other page in this layout (/directory, /body-shops, /privacy…)
   * opens on a light background, where the transparent header was white
   * on near-white and the menu could not be seen until the visitor
   * scrolled.
   */
  const pathname = usePathname()
  const solid = isScrolled || pathname !== '/'
  /**
   * The home page opens with an announcement bar above the nav row, after
   * the reference the client sent on 2026-12-01 ("Now also serving …").
   * It folds away once the visitor scrolls, so the solid header stays slim.
   */
  const showAnnouncement = pathname === '/' && !isScrolled
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false)
      }
    }

    // Check initial scroll position on mount
    handleScroll()

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMobileMenuOpen, handleScroll])

  const closeMobileMenu = () => setIsMobileMenuOpen(false)

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
        solid
          ? 'bg-white shadow-lg shadow-black/5'
          : 'bg-transparent'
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
        <div className="grid h-20 lg:h-24 items-center grid-cols-[auto_1fr_auto]">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center relative z-10 justify-self-start"
            aria-label="Xpert Connect — home"
          >
            <Image
              src="/images/logo.png"
              alt="Xpert Connect"
              width={512}
              height={512}
              className={cn(
                'h-10 lg:h-12 w-auto transition-all duration-300',
                !solid && 'brightness-0 invert'
              )}
              priority
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden xl:block justify-self-center" aria-label="Primary">
            <ul className="flex items-center justify-center gap-0.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      'px-4 py-2 font-heading text-sm font-medium transition-all duration-300 rounded-lg',
                      solid
                        ? 'text-gray-700 hover:text-gold hover:bg-gold/5'
                        : 'text-white/90 hover:text-white hover:bg-white/10'
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center justify-self-end gap-3">
            {/* Professionals Link */}
            <Link
              href="/professionals/login"
              className={cn(
                'hidden md:flex items-center gap-2 rounded-full px-4 py-2.5 font-heading text-sm font-medium transition-all duration-300',
                solid
                  ? 'text-navy hover:text-gold hover:bg-gold/5'
                  : 'text-white/90 hover:text-white hover:bg-white/10'
              )}
            >
              <UserCircle className="h-4 w-4" />
              <span>Professionals</span>
            </Link>

            {/* Phone CTA */}
            <Link
              href="tel:+18449737866"
              className={cn(
                'hidden md:flex items-center gap-2.5 rounded-full px-6 py-3 font-heading text-sm font-bold transition-all duration-300',
                solid
                  ? 'bg-gold text-navy-dark hover:bg-gold-dark hover:text-white shadow-lg shadow-gold/25'
                  : 'bg-white/10 backdrop-blur-sm text-white border border-white/20 hover:bg-white/20'
              )}
            >
              <Phone className="h-4 w-4" />
              <span>1-844-XPERT-NOW</span>
            </Link>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-lg xl:hidden transition-colors',
                solid ? 'text-navy' : 'text-white'
              )}
              aria-label="Toggle menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        id="mobile-menu"
        className={cn(
          'absolute left-0 right-0 top-full bg-white shadow-xl transition-all duration-300 xl:hidden rounded-b-2xl overflow-hidden',
          isMobileMenuOpen
            ? 'opacity-100 visible translate-y-0'
            : 'opacity-0 invisible -translate-y-4'
        )}
      >
        <nav className="container mx-auto px-4 py-6" aria-label="Mobile">
          <ul className="space-y-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={closeMobileMenu}
                  className="block rounded-xl px-4 py-3 text-center font-heading text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gold"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/professionals/login"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-heading text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gold"
              >
                <UserCircle className="h-4 w-4" />
                <span>Professionals</span>
              </Link>
            </li>
            <li className="pt-4">
              <Link
                href="tel:+18449737866"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 rounded-xl bg-gold px-4 py-4 font-heading text-sm font-bold text-navy-dark shadow-lg shadow-gold/25"
              >
                <Phone className="h-4 w-4" />
                <span>1-844-XPERT-NOW</span>
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
