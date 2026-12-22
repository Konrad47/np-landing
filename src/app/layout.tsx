import type { Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';

// Each family is split into a Latin and a Latin-Extended file (Polish letters). The unicode ranges
// tell the browser which one to load, and globals.css joins both parts in --display and --sans.
// The ranges are repeated because next/font accepts only literal values. The automatic fallback
// font is off: it would come before the second part and take over the Polish letters.
const newsreaderLatin = localFont({
  src: [
    { path: './fonts/newsreader-latin-wght-normal.woff2', weight: '200 800', style: 'normal' },
    { path: './fonts/newsreader-latin-wght-italic.woff2', weight: '200 800', style: 'italic' },
  ],
  variable: '--font-newsreader-latin',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }],
});
const newsreaderLatinExt = localFont({
  src: [
    { path: './fonts/newsreader-latin-ext-wght-normal.woff2', weight: '200 800', style: 'normal' },
    { path: './fonts/newsreader-latin-ext-wght-italic.woff2', weight: '200 800', style: 'italic' },
  ],
  variable: '--font-newsreader-latin-ext',
  adjustFontFallback: false,
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
});
const dmSansLatin = localFont({
  src: [{ path: './fonts/dm-sans-latin-wght-normal.woff2', weight: '100 1000', style: 'normal' }],
  variable: '--font-dm-sans-latin',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }],
});
const dmSansLatinExt = localFont({
  src: [{ path: './fonts/dm-sans-latin-ext-wght-normal.woff2', weight: '100 1000', style: 'normal' }],
  variable: '--font-dm-sans-latin-ext',
  adjustFontFallback: false,
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }],
});

const fonts = [newsreaderLatin, newsreaderLatinExt, dmSansLatin, dmSansLatinExt].map((font) => font.variable).join(' ');

export const viewport: Viewport = { themeColor: '#67474b' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" className={fonts} data-scroll-behavior="smooth">
      <body id="start">{children}</body>
    </html>
  );
}
