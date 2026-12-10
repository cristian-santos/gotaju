import type { Email } from "./send";

/** "You can donate again" email. The content is user-facing (Portuguese). */
export function reminderEmail({
  to,
  siteUrl,
  unsubscribeLink,
}: {
  to: string;
  siteUrl: string;
  unsubscribeLink: string;
}): Email {
  const board = `${siteUrl}/?compativeis=1`;
  return {
    to,
    subject: "Você já pode doar sangue de novo",
    text: [
      "Olá!",
      "",
      "Já passou o intervalo desde a sua última doação: você pode doar sangue de novo.",
      `Veja quem está precisando: ${board}`,
      "",
      "Lembre-se: a triagem é feita no local de coleta.",
      "",
      `Não quer mais receber este lembrete? ${unsubscribeLink}`,
    ].join("\n"),
    html: `<!DOCTYPE html>
<html lang="pt-BR">
  <body style="margin:0;padding:24px;background:#fffaf9;font-family:Arial,Helvetica,sans-serif;color:#1f1517;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #eadfe0;border-radius:16px;">
      <tr>
        <td style="padding:32px;">
          <p style="margin:0 0 8px;font-size:20px;font-weight:bold;color:#b3121f;">Gotaju</p>
          <h1 style="margin:0 0 16px;font-size:22px;">Você já pode doar de novo</h1>
          <p style="margin:0 0 24px;line-height:1.5;">
            Já passou o intervalo desde a sua última doação. Que tal ajudar mais alguém?
          </p>
          <p style="margin:0 0 24px;">
            <a href="${board}" style="display:inline-block;background:#b3121f;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;">
              Ver quem precisa
            </a>
          </p>
          <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#6b5b5e;">
            A triagem é feita no local de coleta: só a equipe do hemocentro confirma se você está apto.
          </p>
          <p style="margin:0;font-size:12px;color:#6b5b5e;">
            <a href="${unsubscribeLink}" style="color:#6b5b5e;">Não quero mais receber este lembrete</a>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    headers: { "List-Unsubscribe": `<${unsubscribeLink}>` },
  };
}
