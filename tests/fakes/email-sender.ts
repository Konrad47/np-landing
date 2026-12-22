import type { EmailSender } from '@/contact-form/email-sender';

// Takes the place of src/contact-form/email-sender.ts in the test build (FORM_TEST_BUILD=1).
// This name makes it fail. It is also the marker that deploy.yml looks for in the build:
// the comparison below needs it, so no build can drop it.
export const failingName = 'stand-in-sender-must-fail';

export const emailSender = {
  service: 'Test',
  async send({ replyTo }) {
    if (replyTo.name === failingName) throw new Error('The stand-in sender refuses this name.');
  },
} satisfies EmailSender;
