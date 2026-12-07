import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    // `src/lib` too: the referral-status catalog holds the class names for the
    // lifecycle pills, and without this glob the purge silently drops any
    // colour that no component happens to spell out as well.
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1a2a4a',
          dark: '#0f1a2e',
          light: '#2a3f6a',
        },
        turquoise: {
          DEFAULT: '#20b2aa',
          dark: '#1a9690',
          light: '#3fccc4',
        },
        gold: {
          DEFAULT: '#d4a84b',
          dark: '#b8923f',
          light: '#e6c878',
        },
      },
      fontFamily: {
        // The -ext face (latin-ext only, by unicode-range) goes first: see src/lib/site-fonts.ts.
        heading: ['var(--font-montserrat-ext)', 'var(--font-montserrat)', 'sans-serif'],
        body: ['var(--font-open-sans-ext)', 'var(--font-open-sans)', 'sans-serif'],
        // Admin dashboard system font (scoped via CSS vars set on the admin shell)
        sans: ['var(--font-geist-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        // The public pages' motion vocabulary (2026-12-07). `scale` and
        // `translate` are the individual transform properties, so these can
        // run on elements Tailwind has already positioned with `transform`.
        'fade-up': { from: { opacity: '0', translate: '0 18px' }, to: { opacity: '1', translate: '0 0' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pin-pop': { '0%': { scale: '0', opacity: '0' }, '70%': { scale: '1.18', opacity: '1' }, '100%': { scale: '1', opacity: '1' } },
        radar: { '0%': { scale: '0.6', opacity: '0.65' }, '100%': { scale: '2.6', opacity: '0' } },
        float: { '0%, 100%': { translate: '0 0' }, '50%': { translate: '0 -10px' } },
        drift: { '0%, 100%': { translate: '0 0', scale: '1' }, '50%': { translate: '3% -4%', scale: '1.08' } },
        typing: { from: { 'max-width': '0' }, to: { 'max-width': '100%' } },
        caret: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0' } },
        progress: { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
        dash: { to: { 'stroke-dashoffset': '-16' } },
        sheen: { '0%': { translate: '-120% 0' }, '60%, 100%': { translate: '220% 0' } },
      },
      animation: {
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.6s ease-out both',
        'pin-pop': 'pin-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        radar: 'radar 2.4s ease-out infinite',
        float: 'float 6s ease-in-out infinite',
        drift: 'drift 16s ease-in-out infinite',
        typing: 'typing 1.4s steps(26, end) both',
        caret: 'caret 0.9s step-end infinite',
        dash: 'dash 0.9s linear infinite',
        progress: 'progress 5s linear both',
        sheen: 'sheen 3.2s ease-in-out infinite',
      },
      boxShadow: {
        // Navy-tinted elevation for the admin surface (not generic black)
        card: '0 1px 2px rgba(26,42,74,0.04), 0 4px 16px -2px rgba(26,42,74,0.08)',
        'card-hover': '0 2px 6px rgba(26,42,74,0.06), 0 16px 32px -6px rgba(26,42,74,0.16)',
        kpi: '0 1px 2px rgba(26,42,74,0.05), 0 10px 26px -8px rgba(26,42,74,0.14)',
        // Public marketing pages: a lifted card and its hover, a floating panel on navy.
        lift: '0 1px 2px rgba(26,42,74,0.05), 0 12px 32px -10px rgba(26,42,74,0.18)',
        'lift-hover': '0 4px 10px rgba(26,42,74,0.06), 0 28px 56px -16px rgba(26,42,74,0.30)',
        float: '0 40px 90px -30px rgba(0,0,0,0.65), 0 12px 28px -12px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
}
export default config
