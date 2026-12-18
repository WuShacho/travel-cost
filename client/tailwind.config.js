/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Black — primary, authority & trust
        primary: '#000000',
        primaryLight: '#1F2937',
        primaryDark: '#000000',
        // Emerald — accent, financial positive
        accent: '#10B981',
        accentLight: '#34D399',
        accentDark: '#059669',
        // Functional
        success: '#10B981',
        danger: '#EF4444',
        // Light surfaces
        bg: '#F7F8FA',
        surface: '#FFFFFF',
        surfaceHover: '#F3F4F6',
        // Text
        ink: '#1F2937',
        inkSoft: '#6B7280',
        // Legacy aliases for compatibility
        ivory: '#F7F8FA',
        mist: '#E5E7EB',
      },
      fontFamily: {
        serif: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      borderWidth: {
        3: '3px',
      },
    },
  },
  plugins: [],
};
