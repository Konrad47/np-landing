'use server';

import { headers } from 'next/headers';
import { emailSender } from '@/contact-form/email-sender';
import { formRateLimit } from '@/contact-form/rate-limit';
import { submitContactForm, type FormResult } from '@/contact-form/submit';
import { formSettings } from '@/contact-form/switch';
import { contact } from '@/content/contact';

export async function sendContactForm(data: FormData): Promise<FormResult> {
  // Cloudflare sets the visitor's address; it is the rate limit's key and is never logged.
  const visitorKey = (await headers()).get('cf-connecting-ip') ?? 'unknown';
  return submitContactForm(data, {
    settings: formSettings(),
    sender: emailSender,
    fetch,
    recipient: contact.email.text,
    rateLimit: formRateLimit,
    visitorKey,
  });
}
