/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './pages/**/*.html',
        './public/js/**/*.js'
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                'on-error-container': '#93000a',
                'on-secondary-fixed': '#131b2e',
                'on-secondary': '#ffffff',
                'error-container': '#ffdad6',
                'tertiary-fixed-dim': '#ffb596',
                'tertiary-container': '#bc4800',
                'inverse-on-surface': '#eaf1ff',
                'on-surface': '#0b1c30',
                'primary-fixed': '#dbe1ff',
                'error': '#ba1a1a',
                'on-error': '#ffffff',
                'surface-dim': '#cbdbf5',
                'surface-container-high': '#dce9ff',
                'secondary': '#565e74',
                'on-secondary-fixed-variant': '#3f465c',
                'surface-container-low': '#eff4ff',
                'inverse-primary': '#b4c5ff',
                'surface-tint': '#0053db',
                'surface-container': '#e5eeff',
                'inverse-surface': '#213145',
                'on-tertiary': '#ffffff',
                'surface-bright': '#f8f9ff',
                'secondary-fixed-dim': '#bec6e0',
                'on-primary-fixed-variant': '#003ea8',
                'on-secondary-container': '#5c647a',
                'primary-container': '#2563eb',
                'outline': '#737686',
                'primary': '#004ac6',
                'on-tertiary-container': '#ffede6',
                'secondary-container': '#dae2fd',
                'secondary-fixed': '#dae2fd',
                'on-primary': '#ffffff',
                'on-primary-container': '#eeefff',
                'on-tertiary-fixed': '#360f00',
                'tertiary': '#943700',
                'surface-variant': '#d3e4fe',
                'surface-container-lowest': '#ffffff',
                'surface': '#f8f9ff',
                'on-tertiary-fixed-variant': '#7d2d00',
                'on-background': '#0b1c30',
                'on-surface-variant': '#434655',
                'primary-fixed-dim': '#b4c5ff',
                'outline-variant': '#c3c6d7',
                'tertiary-fixed': '#ffdbcd',
                'background': '#f8f9ff',
                'surface-container-highest': '#d3e4fe',
                'on-primary-fixed': '#00174b'
            },
            borderRadius: {
                DEFAULT: '0.25rem',
                lg: '0.5rem',
                xl: '0.75rem',
                full: '9999px'
            },
            spacing: {
                md: '1rem',
                gutter: '1.5rem',
                base: '4px',
                '2xl': '3rem',
                xl: '2rem',
                'margin-mobile': '1rem',
                sm: '0.5rem',
                xs: '0.25rem',
                'margin-desktop': '2.5rem',
                lg: '1.5rem'
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            fontSize: {
                'headline-lg': ['32px', { lineHeight: '40px', letterSpacing: '-0.01em', fontWeight: '600' }],
                'label-md': ['14px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '500' }],
                'body-lg': ['18px', { lineHeight: '28px', fontWeight: '400' }],
                'headline-lg-mobile': ['24px', { lineHeight: '32px', fontWeight: '600' }],
                'body-sm': ['14px', { lineHeight: '20px', fontWeight: '400' }],
                'body-md': ['16px', { lineHeight: '24px', fontWeight: '400' }],
                'label-sm': ['12px', { lineHeight: '16px', fontWeight: '600' }],
                'display-lg': ['48px', { lineHeight: '56px', letterSpacing: '-0.02em', fontWeight: '700' }],
                'headline-sm': ['20px', { lineHeight: '28px', fontWeight: '600' }],
                'headline-md': ['24px', { lineHeight: '32px', fontWeight: '600' }]
            }
        }
    },
    plugins: [
        require('@tailwindcss/forms')
    ]
};
