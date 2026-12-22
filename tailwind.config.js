/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '2rem', screens: { '2xl': '1400px' } },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // Construct OS's brand palette (globals.css); a site theme overrides the variables.
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          deep: 'rgb(var(--brand-deep) / <alpha-value>)',
          soft: 'rgb(var(--brand-soft) / <alpha-value>)',
          strong: 'rgb(var(--brand-strong) / <alpha-value>)',
          tint: 'rgb(var(--brand-tint) / <alpha-value>)',
          'glow-a': 'rgb(var(--brand-glow-a) / <alpha-value>)',
          'glow-b': 'rgb(var(--brand-glow-b) / <alpha-value>)',
          line: 'rgb(var(--brand-line) / <alpha-value>)',
          field: 'rgb(var(--brand-field) / <alpha-value>)',
          'canvas-a': 'rgb(var(--brand-canvas-a) / <alpha-value>)',
          'canvas-b': 'rgb(var(--brand-canvas-b) / <alpha-value>)',
          'canvas-c': 'rgb(var(--brand-canvas-c) / <alpha-value>)',
          'night-a': 'rgb(var(--brand-night-a) / <alpha-value>)',
          'night-b': 'rgb(var(--brand-night-b) / <alpha-value>)',
          'night-c': 'rgb(var(--brand-night-c) / <alpha-value>)',
          'night-card': 'rgb(var(--brand-night-card) / <alpha-value>)',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
