// The only place where an email service is added. While the value is null, the form cannot be
// switched on. Import it only as '@/contact-form/email-sender': the test build replaces that path.

export type Email = {
  subject: string;
  /** The visitor. Belongs in reply-to, never in the sender's address. */
  replyTo: { name: string; address: string };
  message: string;
};

export type EmailSender = {
  /** The service's name, as the privacy policy shows it. */
  service: string;
  /** Resolves only when the service confirms the email; rejects when it does not within 10 seconds. */
  send: (email: Email) => Promise<void>;
};

export const emailSender: EmailSender | null = null;
