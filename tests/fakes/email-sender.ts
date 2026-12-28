import type { EmailSender } from '@/contact-form/email-sender';

// Takes the place of src/contact-form/email-sender.ts in the test build (FORM_TEST_BUILD=1).
// This name makes it fail. It is also the marker that deploy.yml looks for in the build:
// the comparison below needs it, so no build can drop it.
export const failingName = 'stand-in-sender-must-fail';

export const emailSender = {
  service: 'Test',
  async send({ from, to, replyTo }) {
    // As the real service would, it refuses a recipient that is not an address, and it checks that
    // the visitor's address never takes the sender's place.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new Error('The stand-in sender refuses this recipient.');
    if (!from.startsWith('formularz@')) throw new Error('The stand-in sender refuses this sender address.');
    if (replyTo.name === failingName) throw new Error('The stand-in sender refuses this name.');
  },
} satisfies EmailSender;
