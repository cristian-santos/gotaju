import "server-only";

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
};

/**
 * Sends an email. In production it uses Resend (RESEND_API_KEY). In
 * development, without a key, it delivers to the local Supabase Mailpit
 * (http://localhost:44324): nothing leaves the machine.
 */
export async function sendEmail(email: Email): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "Gotaju <nao-responda@gotaju.j2ssoftware.com.br>";
  const apiKey = process.env.RESEND_API_KEY;

  if (apiKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: email.headers,
      }),
    });
    if (!response.ok) {
      throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
    }
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("RESEND_API_KEY is not set.");
  }

  const mailpit = process.env.MAILPIT_URL ?? "http://127.0.0.1:44324";
  const [, name = "Gotaju", address = from] = from.match(/^(.*?)\s*<(.+)>$/) ?? [];
  const response = await fetch(`${mailpit}/api/v1/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      From: { Name: name, Email: address },
      To: [{ Email: email.to }],
      Subject: email.subject,
      HTML: email.html,
      Text: email.text,
      Headers: email.headers,
    }),
  });
  if (!response.ok) {
    throw new Error(`Mailpit responded ${response.status}: ${await response.text()}`);
  }
}
