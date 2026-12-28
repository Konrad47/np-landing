import type { FormRateLimit } from '@/contact-form/rate-limit';

// Takes the place of src/contact-form/rate-limit.ts in the test build (FORM_TEST_BUILD=1), whose
// e2e tests send many messages from one address. This name makes it refuse. It is also a marker
// that deploy.yml looks for in the build: the comparison below needs it, so no build can drop it.
export const limitReachedName = 'stand-in-limit-reached';

export const formRateLimit = {
  async allows(_key, visitorName) {
    return visitorName !== limitReachedName;
  },
} satisfies FormRateLimit;
