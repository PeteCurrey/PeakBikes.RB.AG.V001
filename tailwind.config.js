/**
 * The one Peak Bikes palette. Shop, workshop, account and admin all use it.
 *
 * Use these names in components. Raw hex values are refused by
 * tests/unit/design-tokens.test.mjs, which also checks the contrast of every
 * text and background pair listed there.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        page: '#F7F7F5',
        surface: '#FFFFFF',
        sunken: '#F0F0EC',
        // Text on light surfaces
        ink: '#17191B',
        body: '#373B3E',
        muted: '#5C6063',
        // Rules. `line-strong` is for form controls, which need 3:1
        line: '#E5E5E2',
        'line-strong': '#858A88',
        // Peak Bikes green. `brand-light` and `brand-pale` are for dark sections
        brand: '#4A6B4E',
        'brand-dark': '#39543C',
        'brand-light': '#8BAA8E',
        'brand-pale': '#A3BFA5',
        sage: '#D9E2D4',
        success: '#047857',
        // Deliberate dark feature sections only
        night: '#17191B',
        'night-raised': '#25292C',
        'on-dark': '#F7F7F5',
        'on-dark-soft': '#D3D6D2',
        // ALKOTA pages only
        alkota: '#E65B27',
        'alkota-dark': '#B8431A',
      },
      // The strip of shop facts near the foot of the home page
      keyframes: { marquee: { to: { transform: 'translateX(-50%)' } } },
      animation: { marquee: 'marquee 36s linear infinite' },
      fontFamily: {
        sans: ['var(--font-work)', '"Work Sans"', 'sans-serif'],
        display: ['var(--font-work)', '"Work Sans"', 'sans-serif'],
        body: ['var(--font-work)', '"Work Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
