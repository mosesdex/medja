import "server-only";

/**
 * Transactional email through DexMail (POST /api/send), which hands the
 * message to DEXMTA. No third-party email service.
 *
 * Env: DEXMAIL_URL, DEXMAIL_API_KEY (a dxk_… key with the sender role),
 * DEXMAIL_FROM_EMAIL, DEXMAIL_FROM_NAME.
 */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  idempotencyKey?: string;
}): Promise<void> {
  const url = process.env.DEXMAIL_URL;
  const key = process.env.DEXMAIL_API_KEY;

  if (!url || !key) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured (DEXMAIL_URL / DEXMAIL_API_KEY).");
    }
    // Local development without DexMail running: show the mail in the server log.
    console.info(`[dexmail:dev] to=${opts.to} subject="${opts.subject}"\n${opts.html}`);
    return;
  }

  const res = await fetch(`${url.replace(/\/$/, "")}/api/send`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
      ...(opts.idempotencyKey ? { "idempotency-key": opts.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      from_email: process.env.DEXMAIL_FROM_EMAIL ?? "no-reply@medja.app",
      from_name: process.env.DEXMAIL_FROM_NAME ?? "Medja",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`DexMail send failed (${res.status}) ${detail}`.trim());
  }
}
