import { z } from 'zod';

// The limits of the old site. For each field the first broken rule gives the message.
export const contactSchema = z.object({
  name: z
    .string({ error: 'Wpisz imię.' })
    .refine((name) => name.trim() !== '', { error: 'Wpisz imię.' })
    .refine((name) => !/[\r\n\0]/.test(name), { error: 'Wpisz imię w jednym wierszu.' })
    .max(60, { error: 'Imię może mieć najwyżej 60 znaków.' })
    .transform((name) => name.trim()),
  email: z
    .string({ error: 'Sprawdź adres e-mail.' })
    .max(200, { error: 'Sprawdź adres e-mail.' })
    .regex(/^[a-zA-Z0-9._%+'-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, { error: 'Sprawdź adres e-mail.' }),
  message: z
    .string({ error: 'Wiadomość może mieć najwyżej 700 znaków.' })
    // Browsers count a line break as one character, but send two.
    .transform((message) => message.replace(/\r\n?/g, '\n'))
    .pipe(z.string().max(700, { error: 'Wiadomość może mieć najwyżej 700 znaków.' })),
});
