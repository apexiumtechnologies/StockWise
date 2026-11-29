/* Shared StockWise theme. Load AFTER the Tailwind CDN script on every page. */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#0F766E', dark: '#0B5E58', tint: '#E4F2F0' }, // teal from the dashboard
        ink: '#10292F',      // dark teal-navy text
        mute: '#5D6F75',     // secondary text
        page: '#F4F8F8',     // app background
        line: '#E3ECEC',     // borders
        warn: '#B45309',     // low-stock warnings only
        warntint: '#FEF3C7'
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] }
    }
  }
};

/* Reusable component classes, so every page looks the same */
const s = document.createElement('style');
s.type = 'text/tailwindcss';
s.textContent = `
@layer components {
  .card { @apply bg-white border border-line rounded-2xl; }
  .btn { @apply inline-flex items-center justify-center min-h-11 px-5 rounded-xl font-semibold text-sm transition-colors; }
  .btn-primary { @apply bg-brand text-white hover:bg-brand-dark; }
  .btn-ghost { @apply bg-white text-ink border border-ink/20 hover:bg-page; }
  .badge { @apply inline-block rounded-full px-2.5 py-1 text-xs font-semibold bg-brand-tint text-brand; }
  .badge-warn { @apply bg-warntint text-warn; }
  .navlink { @apply flex items-center min-h-11 px-3 rounded-xl text-sm font-semibold text-mute hover:bg-page whitespace-nowrap; }
  .navlink-on { @apply bg-brand-tint text-brand; }
  .th { @apply text-left text-xs font-semibold tracking-wider text-mute px-5 py-3 bg-page whitespace-nowrap; }
  .td { @apply px-5 py-4 text-sm whitespace-nowrap; }
  .field { @apply w-full min-h-11 rounded-xl border border-line bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand; }
}`;
document.head.appendChild(s);

/* Clear keyboard focus ring on every link, button and field (accessibility) */
const f = document.createElement('style');
f.textContent = ':focus-visible{outline:3px solid #0F766E;outline-offset:2px}';
document.head.appendChild(f);