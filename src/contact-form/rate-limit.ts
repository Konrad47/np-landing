// The form's rate limit: the Worker's `ratelimits` binding FORM_RATE_LIMIT (wrangler.jsonc), 3
// messages per 60 seconds per visitor address. Import it only as '@/contact-form/rate-limit': the
// test build replaces that path with tests/fakes/rate-limit.ts.

import { getCloudflareContext } from '@opennextjs/cloudflare';

export type FormRateLimit = {
  /** True while the visitor may send. The stand-in of the test build decides by the visitor's name. */
  allows: (key: string, visitorName: string) => Promise<boolean>;
};

// Without the binding, or when it fails, the message is still sent: Turnstile still checks every
// message, and the email goes only to the practice. Each case logs a fixed code.
export const formRateLimit: FormRateLimit = {
  async allows(key) {
    try {
      const limiter = getCloudflareContext().env.FORM_RATE_LIMIT;
      if (!limiter) {
        console.error('contact: rate-limit-unavailable');
        return true;
      }
      return (await limiter.limit({ key })).success;
    } catch {
      console.error('contact: rate-limit-failed');
      return true;
    }
  },
};
