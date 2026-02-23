/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      // Extensions personnalisées pour remplacer les styles custom
      width: {
        '70': '17.5rem', // 280px pour la sidebar
      },
      fontFamily: {
        'calibri': ['Calibri', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        '10pt': '10pt',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-in': 'slideIn 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [
    require('daisyui'),
    require('@tailwindcss/typography'), // Pour le rendu Markdown
  ],
  daisyui: {
    themes: ["light"], // Single theme for smaller CSS bundle (saves ~80KB)
    darkTheme: "light",
    base: true,
    styled: true,
    utils: true,
    prefix: "",
    logs: false, // Disable logs in production
    themeRoot: ":root",
  },
}