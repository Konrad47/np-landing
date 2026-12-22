'use server';

import { emailSender } from '@/contact-form/email-sender';
import { submitContactForm, type FormResult } from '@/contact-form/submit';
import { formSettings } from '@/contact-form/switch';

export async function sendContactForm(data: FormData): Promise<FormResult> {
  return submitContactForm(data, { settings: formSettings(), sender: emailSender, fetch });
}
