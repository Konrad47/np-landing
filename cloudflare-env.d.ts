// The Worker's own bindings from wrangler.jsonc, as `getCloudflareContext().env` shows them. Only
// the parts the site calls are typed. Both are optional: `next dev` has no Cloudflare context, and
// the rate limit may be removed from wrangler.jsonc (docs/hand-over.md § 6).

interface CloudflareEnv {
  /** Cloudflare Email Service (`send_email`). Rejects with an Error whose `code` is `E_…`. */
  EMAIL?: {
    send(message: {
      from: { email: string; name: string };
      to: string;
      replyTo: { email: string; name: string };
      subject: string;
      text: string;
    }): Promise<unknown>;
  };
  /** The form's rate limit (`ratelimits`): 3 per 60 seconds per key. */
  FORM_RATE_LIMIT?: {
    limit(options: { key: string }): Promise<{ success: boolean }>;
  };
}
