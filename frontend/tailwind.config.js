// tailwind.config.js - EcoCode v2 Design System
// Color palette derived from HappyHues #5 (happyhues.co/palettes/5)
// Key principle: amber accent on forest green bg - NO green-on-green blending
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // -- Backgrounds (dark forest, not pure black) --------------
        'eco-bg':        '#0b1a14',   // deep forest - softer than pure black
        'eco-surface':   '#112318',   // section/panel bg
        'eco-card':      '#172e1f',   // card bg
        'eco-border':    '#234d32',   // borders

        // -- Text --------------------------------------------------
        'eco-text':      '#f2f7f5',   // warm cream - HappyHues #5 text
        'eco-muted':     '#8db89e',   // muted green-grey
        'eco-dim':       '#4d7a60',   // very dim labels

        // -- Primary accent - AMBER (replaces flat green as accent) -
        // This is what fixes green-on-green blending
        'eco-amber':     '#faae2b',   // HappyHues #5 highlight - main CTA
        'eco-amber-dim': '#c4870e',   // darker amber for hover

        // -- Secondary accent - Forest green for structural elements -
        'eco-green':     '#27b67a',   // bright emerald - data, scores
        'eco-green-deep':'#00473e',   // HappyHues #5 bg variant
        'eco-green-dim': '#1a6b47',   // subtle green tones

        // -- Tertiary - Teal for charts and data visualization ------
        'eco-teal':      '#0a9396',
        'eco-teal-light':'#12c4c8',

        // -- Semantic ----------------------------------------------
        'eco-red':       '#fa5246',   // HappyHues #5 - errors, critical
        'eco-orange':    '#f4a261',   // warnings, moderate pollution
        'eco-pink':      '#ffa8ba',   // HappyHues #5 - accents
      },
      fontFamily: {
        display: ['"Chakra Petch"', 'monospace'],
        body:    ['"DM Sans"', '"Bricolage Grotesque"', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        // Larger base sizes - previous sizes were too small
        'xs':   ['0.75rem',  { lineHeight: '1.5' }],
        'sm':   ['0.875rem', { lineHeight: '1.6' }],
        'base': ['1rem',     { lineHeight: '1.7' }],
        'lg':   ['1.125rem', { lineHeight: '1.7' }],
        'xl':   ['1.25rem',  { lineHeight: '1.6' }],
        '2xl':  ['1.5rem',   { lineHeight: '1.4' }],
        '3xl':  ['1.875rem', { lineHeight: '1.3' }],
        '4xl':  ['2.25rem',  { lineHeight: '1.2' }],
        '5xl':  ['3rem',     { lineHeight: '1.1' }],
        '6xl':  ['3.75rem',  { lineHeight: '1.05' }],
        '7xl':  ['4.5rem',   { lineHeight: '1' }],
        '8xl':  ['6rem',     { lineHeight: '1' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      borderRadius: {
        'xl':  '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
    },
  },
  plugins: [],
}
