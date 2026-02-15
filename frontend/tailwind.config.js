/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Brand Palette — warm, bold, premium
                brand: {
                    50: '#FFF7F0',
                    100: '#FFEDE0',
                    200: '#FFD5B8',
                    300: '#FFB088',
                    400: '#FF8F5E',
                    500: '#FF6B2C',   // PRIMARY ORANGE
                    600: '#E85A1E',
                    700: '#CC4A14',
                    800: '#993A10',
                    900: '#662A0C',
                },
                surface: {
                    50: '#FDFCFA',   // Page background (warm white)
                    100: '#F5F0EB',   // Card background (cream)
                    200: '#EDE5DB',   // Hover / borders
                    300: '#D6CBC0',   // Muted elements
                },
                ink: {
                    DEFAULT: '#1A1A1A', // Primary text
                    light: '#6B6B6B', // Secondary text
                    muted: '#9A9A9A', // Tertiary / placeholders
                },
                dark: {
                    950: '#0A0A0A',
                    900: '#141414',
                    800: '#1E1E1E',
                    700: '#2D2D2D',
                },
            },
            fontFamily: {
                display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
                sans: ['"Inter"', 'system-ui', 'sans-serif'],
                mono: ['"JetBrains Mono"', 'monospace'],
            },
            fontSize: {
                'hero': ['clamp(3rem, 7vw, 6rem)', { lineHeight: '0.95', letterSpacing: '-0.03em', fontWeight: '700' }],
                'display': ['clamp(2rem, 4vw, 3.5rem)', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
                'title': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
            },
            borderRadius: {
                '4xl': '2rem',
                '5xl': '2.5rem',
            },
            animation: {
                'float': 'float 6s ease-in-out infinite',
                'float-slow': 'float 8s ease-in-out infinite',
                'float-delay': 'float 6s ease-in-out 2s infinite',
                'hero-float': 'hero-float 8s ease-in-out infinite',
                'pulse-soft': 'pulse-soft 3s ease-in-out infinite',
                'slide-up': 'slide-up 0.6s ease-out forwards',
                'fade-in': 'fade-in 0.8s ease-out forwards',
                'spin-slow': 'spin 20s linear infinite',
                'marquee': 'marquee 30s linear infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-12px)' },
                },
                'hero-float': {
                    '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
                    '50%': { transform: 'translateY(-16px) rotate(1deg)' },
                },
                'pulse-soft': {
                    '0%, 100%': { opacity: '0.6' },
                    '50%': { opacity: '1' },
                },
                'slide-up': {
                    from: { transform: 'translateY(30px)', opacity: '0' },
                    to: { transform: 'translateY(0)', opacity: '1' },
                },
                'fade-in': {
                    from: { opacity: '0' },
                    to: { opacity: '1' },
                },
                marquee: {
                    from: { transform: 'translateX(0)' },
                    to: { transform: 'translateX(-50%)' },
                },
            },
            boxShadow: {
                'card': '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)',
                'card-lg': '0 4px 6px rgba(0,0,0,0.04), 0 12px 28px rgba(0,0,0,0.06)',
                'glow': '0 0 40px rgba(255,107,44,0.15)',
                'glow-lg': '0 0 80px rgba(255,107,44,0.2)',
            },
        },
    },
    plugins: [],
}
