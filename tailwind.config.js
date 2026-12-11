// As cores con var(--…) non admiten opacidade (bg-xogun-accent/10) por si soas:
// esta función xera color-mix() cando se pide opacidade e a variable tal cal se non.
const withAlpha = (name) => ({ opacityValue }) =>
  opacityValue === undefined || String(opacityValue).startsWith('var(')
    ? `var(${name})`
    : `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        xogun: {
          bg:      withAlpha('--xogun-bg'),
          surface: withAlpha('--xogun-surface'),
          card:    withAlpha('--xogun-card'),
          border:  withAlpha('--xogun-border'),
          accent:  withAlpha('--xogun-accent'),
          gold:    withAlpha('--xogun-gold'),
          text:    withAlpha('--xogun-text'),
          muted:   withAlpha('--xogun-muted'),
          red:     '#d4463a',
          green:   '#4caf7d',
        }
      },
      fontFamily: {
        display: ['"Cinzel"', 'Georgia', 'serif'],
        body:    ['"Inter"', 'system-ui', 'sans-serif'],
        mono:    ['"IBM Plex Mono"', 'monospace'],
      },
      animation: {
        'fade-in':    'fadeIn .25s ease-out',
        'slide-up':   'slideUp .3s ease-out',
        'pop':        'pop .4s ease-out',
      },
      keyframes: {
        fadeIn:  { from: { opacity: 0 },                        to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pop:     { '0%': { transform: 'scale(1.2)' }, '60%': { transform: 'scale(.95)' }, '100%': { transform: 'scale(1)' } },
      }
    },
  },
  plugins: [],
}
