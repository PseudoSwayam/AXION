/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF8F2',
        canvas: '#F3ECE0',
        rule: '#E4DACB',
        ruleSoft: '#EDE5D8',
        ink: '#1A1714',
        ink2: '#5C544A',
        ink3: '#7A7165',
        kernel: '#161412',
        kernel2: '#1C1916',
        kernText: '#E8E0D2',
        kernDim: '#8A8073',
        kernRule: '#2A2622',
        trusted: '#2F5D8A',
        untrusted: '#A4432F',
        production: '#3E6B4F',
        caution: '#A9822B',
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      maxWidth: { shell: '1200px' },
      fontSize: {
        '2xs': ['10.5px', { lineHeight: '14px', letterSpacing: '0.06em' }],
        xs: ['11.5px', { lineHeight: '16px' }],
        sm: ['13px', { lineHeight: '20px' }],
        base: ['14.5px', { lineHeight: '23px' }],
      },
      transitionDuration: { 150: '150ms', 250: '250ms' },
    },
  },
  plugins: [],
};
