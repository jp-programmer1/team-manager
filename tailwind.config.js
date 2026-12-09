/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Phudu', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Phudu', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Paleta Patio Apps
        tinta: '#0F1513',
        panel: '#1B2625',
        linea: '#2C3836',
        crema: '#F4F3EB',
        papel: '#FFFEF8',
        kraft: '#E9E2C8',
        bosque: {
          DEFAULT: '#245535',
          oscuro: '#0A1F10',
        },
        neon: {
          DEFAULT: '#68F12B',
          fuerte: '#40CE00',
        },
        lima: '#C4FF6B',
        ambar: '#FAB700',
        naranja: {
          DEFAULT: '#F65500',
          texto: '#B23A00',
          suave: '#FF8A4C',
        },
        gris: {
          DEFAULT: '#838B89',
          oscuro: '#4A524F',
          texto: '#2B3330',
        },
        diff: {
          quitado: '#FDE3D6',
          'quitado-fuerte': '#F9B48F',
          agregado: '#DCF8C8',
          'agregado-fuerte': '#9FF36A',
        },
        // Tokens de shadcn (apuntan a la paleta en globals.css)
        ring: {
          DEFAULT: 'var(--ring)',
          50: 'var(--ring) / 50%',
        },
        border: 'var(--border)',
        input: 'var(--input)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
      },
      boxShadow: {
        ficha: '10px 10px 0 #245535',
        carta: '6px 6px 0 #245535',
      },
      backgroundImage: {
        grano: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)',
        barras:
          'repeating-linear-gradient(90deg, #0F1513 0 2px, transparent 2px 5px, #0F1513 5px 6px, transparent 6px 10px)',
      },
      backgroundSize: {
        grano: '4px 4px',
      },
      backgroundColor: {
        background: 'var(--background)',
      },
      textColor: {
        foreground: 'var(--foreground)',
      },
      borderColor: {
        border: 'var(--border)',
      },
      outlineColor: {
        ring: 'var(--ring)',
      },
    },
  },
  plugins: [],
}
