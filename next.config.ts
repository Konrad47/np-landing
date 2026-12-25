import { readFileSync } from 'node:fs';
import type { NextConfig } from 'next';
import type { BookingSettings } from './src/booking/switch.ts';
import { bookingConnectSources, bookingSwitch } from './src/booking/switch.ts';
import { isFormOn } from './src/contact-form/switch.ts';
import { siteOrigin } from './src/lib/origin.ts';

// A domain that is not a plain https address stops the build here, with a message.
const origin = siteOrigin(process.env.SITE_URL);

// The full switch, with the email sender, runs while the home page is prerendered.
const turnstile = isFormOn(process.env.CONTACT_FORM) ? ['https://challenges.cloudflare.com'] : [];

// The form's test build uses a stand-in that accepts messages without sending them.
const testAlias = { '@/contact-form/email-sender': './tests/fakes/email-sender.ts' };

const isDev = process.env.NODE_ENV === 'development';

type Photo = { width: number; file: string };

function deviceSizes(): number[] {
  let list: Record<string, Photo[]>;
  try {
    list = JSON.parse(readFileSync(new URL('./src/lib/photos.generated.json', import.meta.url), 'utf8'));
  } catch {
    throw new Error('src/lib/photos.generated.json is missing. Run "npm run images" first.');
  }
  const widths = new Set(Object.values(list).flatMap((files) => files.map((f) => f.width)));
  return [...widths].sort((a, b) => a - b);
}

/** The booking calendar's settings, from the content the content step wrote before the build. */
function bookingSettings(): BookingSettings {
  let content: { kalendarzRezerwacji: BookingSettings };
  try {
    content = JSON.parse(readFileSync(new URL('./src/content/content.generated.json', import.meta.url), 'utf8'));
  } catch {
    throw new Error('src/content/content.generated.json is missing. Run "npm run content" first.');
  }
  return content.kalendarzRezerwacji;
}

// A calendar that is on without a Cal.com link stops the build here, with a message.
const booking = bookingSettings();
const calendarOn = bookingSwitch(booking).on;

/**
 * Content-Security-Policy. To allow one more source (for example Turnstile, whose
 * script and frame come from challenges.cloudflare.com), add it to `extra`:
 * `extra.script` goes to `script-src`, `extra.frame` to `frame-src` and
 * `extra.connect` to `connect-src` (Cal.com's API, while the booking calendar is on).
 * `frame-src` is written only when a frame source is added; otherwise `default-src` applies.
 */
export function contentSecurityPolicy(extra: { script?: string[]; frame?: string[]; connect?: string[] } = {}): string {
  const script = ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), ...(extra.script ?? [])];
  const connect = ["'self'", ...(isDev ? ['ws:', 'wss:'] : []), ...(extra.connect ?? [])];
  const directives: [string, string[]][] = [
    ['default-src', ["'self'"]],
    ['script-src', script],
    ['style-src', ["'self'", "'unsafe-inline'"]],
    ['img-src', ["'self'", 'data:']],
    ['font-src', ["'self'"]],
    ['connect-src', connect],
    ...(extra.frame?.length ? [['frame-src', ["'self'", ...extra.frame]] as [string, string[]]] : []),
    ['object-src', ["'none'"]],
    ['base-uri', ["'none'"]],
    ['form-action', ["'self'"]],
    ['frame-ancestors', ["'none'"]],
  ];
  return directives.map(([name, sources]) => `${name} ${sources.join(' ')}`).join('; ');
}

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: import.meta.dirname,
    ...(process.env.FORM_TEST_BUILD === '1' && { resolveAlias: testAlias }),
  },
  // Written into the build. TURNSTILE_SECRET_KEY must never be listed here.
  env: {
    SITE_URL: origin,
    CONTACT_FORM: process.env.CONTACT_FORM ?? '',
    FORM_TEST_BUILD: process.env.FORM_TEST_BUILD ?? '',
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY ?? '',
    // From the content, not the environment: the booking section loads the calendar only when "on".
    BOOKING_CALENDAR: calendarOn ? 'on' : '',
  },
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    deviceSizes: deviceSizes(),
    imageSizes: [],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'Content-Security-Policy', value: contentSecurityPolicy({ script: turnstile, frame: turnstile, connect: bookingConnectSources(booking) }) },
          // Without a domain search engines stay out; with one, the header is dropped.
          ...(origin ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
        ],
      },
    ];
  },
};

export default config;
