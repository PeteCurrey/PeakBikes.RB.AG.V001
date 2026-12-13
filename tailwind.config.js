/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Avorria Nocturne Tokens
        'av-abyss':       '#060A14',
        'av-canvas':      '#0A1020',
        'av-panel':       '#111A2E',
        'av-raised':      '#17223A',
        'av-ivory':       '#F2EEE6',
        'av-mist':        '#A9B2C3',
        'av-graphite':    '#7C869A',
        'av-accent':      '#5B8CFF',
        'av-accent-soft': 'rgba(91, 140, 255, 0.22)',
        // Legacy Peak Bikes tokens mapped to Nocturne
        'pb-black':       '#0A1020',
        'pb-black-deep':  '#060A14',
        'pb-black-card':  '#111A2E',
        'pb-black-mid':   '#17223A',
        'pb-black-light': '#17223A',
        'pb-orange':      '#5B8CFF',
        'pb-orange-bright':'#749EFF',
        'pb-orange-dark': '#4A78E8',
        'pb-orange-glow': 'rgba(91, 140, 255, 0.22)',
        'pb-white':       '#F2EEE6',
        'pb-silver':      '#A9B2C3',
        'pb-light-bg':    '#111A2E',
        'pb-border':      'rgba(169, 178, 195, 0.14)',
        'pb-muted':       '#7C869A',
        'pb-success':     '#3DFFA8',
        'pb-sale':        '#5B8CFF',
        // Legacy ThreeDCanScroll tokens mapped to Nocturne
        'rb-navy':        '#060A14',
        'rb-navy-deep':   '#0A1020',
        'rb-navy-card':   '#111A2E',
        'rb-navy-mid':    '#17223A',
        'rb-navy-light':  '#17223A',
        'rb-red':         '#5B8CFF',
        'rb-red-bright':  '#749EFF',
        'rb-red-dark':    '#4A78E8',
        'rb-yellow':      '#F2EEE6',
        'rb-yellow-light':'#F2EEE6',
        'rb-silver':      '#A9B2C3',
        'rb-border':      'rgba(169, 178, 195, 0.14)',
        'rb-muted':       '#7C869A',
      },
      fontFamily: {
        'display': ['"Work Sans"', 'sans-serif'],
        'body':    ['"Work Sans"', 'sans-serif'],
      },
      backgroundImage: {
        'pb-gradient':      'linear-gradient(to bottom, rgba(6,10,20,0) 0%, rgba(6,10,20,0.6) 60%, rgba(10,16,32,1) 100%)',
        'pb-gradient-left': 'linear-gradient(to right, rgba(6,10,20,1) 0%, rgba(6,10,20,0) 100%)',
        'pb-gradient-top':  'linear-gradient(to bottom, rgba(6,10,20,1) 0%, rgba(6,10,20,0) 100%)',
        'pb-gradient-card': 'linear-gradient(135deg, rgba(17,26,46,0.9) 0%, rgba(10,16,32,0) 100%)',
        'pb-orange-gradient':'linear-gradient(135deg, #5B8CFF, #749EFF)',
      },
      animation: {
        'progress-bar':    'progress-bar 5s linear forwards',
        'fade-in':         'fade-in 0.6s ease-out forwards',
        'slide-up':        'slide-up 0.5s cubic-bezier(0.25, 1, 0.5, 1) forwards',
        'slide-in-right':  'slide-in-right 0.4s cubic-bezier(0.25, 1, 0.5, 1) forwards',
        'slide-in-left':   'slide-in-left 0.4s cubic-bezier(0.25, 1, 0.5, 1) forwards',
        'pulse-live':      'pulse-live 2s ease-in-out infinite',
        'ticker':          'ticker 30s linear infinite',
        'float':           'float 4s ease-in-out infinite',
        'glow-pulse':      'glow-pulse 2s ease-in-out infinite',
      },
      keyframes: {
        'progress-bar': {
          '0%':   { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%':   { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'pulse-live': {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.5' },
        },
        'ticker': {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-12px)' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255,92,0,0.3)' },
          '50%':      { boxShadow: '0 0 40px rgba(255,92,0,0.6)' },
        },
      },
      transitionTimingFunction: {
        'pb': 'cubic-bezier(0.25, 1, 0.5, 1)',
      },
      spacing: {
        '18':  '4.5rem',
        '88':  '22rem',
        '100': '25rem',
        '112': '28rem',
        '128': '32rem',
      },
      aspectRatio: {
        '5/2': '5 / 2',
        '3/2': '3 / 2',
        '4/3': '4 / 3',
        '3/4': '3 / 4',
      },
      backdropBlur: {
        'pb': '20px',
      },
    },
  },
  plugins: [],
}
