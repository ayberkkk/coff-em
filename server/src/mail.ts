import nodemailer, { type TransportConfig } from 'nodemailer';

// E-posta gönderimi (şimdilik yalnızca şifre sıfırlama). SMTP_URL yoksa gönderilmez:
// geliştirmede mesaj sunucu konsoluna yazılır (bağlantıyı oradan açabilirsin), üretimde yalnızca uyarı.

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(msg: MailMessage): Promise<void>;
}

export interface MailConfig {
  /** smtp://kullanici:sifre@host:587 veya smtps://…:465 */
  smtpUrl?: string;
  from: string;
  /** Kullanıcının gördüğü kök adres (bağlantılar buna göre kurulur), sonda / olmadan */
  appUrl: string;
  production: boolean;
}

export function mailConfigFromEnv(env: NodeJS.ProcessEnv = process.env): MailConfig {
  return {
    smtpUrl: env.SMTP_URL?.trim() || undefined,
    from: env.MAIL_FROM?.trim() || "Coff'em <no-reply@coffem.local>",
    appUrl: (env.APP_URL?.trim() || 'http://localhost:8080').replace(/\/+$/, ''),
    production: env.NODE_ENV === 'production',
  };
}

/**
 * `transport` verilirse (testlerde jsonTransport/streamTransport) o kullanılır; yoksa SMTP_URL.
 * İkisi de yoksa konsol yedeği. SMTP kimlik bilgileri asla loglanmaz.
 */
export function createMailer(cfg: MailConfig, opts: { transport?: TransportConfig; log?: (msg: string) => void } = {}): Mailer {
  const log = opts.log ?? console.log;
  const config = opts.transport ?? cfg.smtpUrl;
  if (!config) {
    log(
      cfg.production
        ? 'warning: SMTP_URL ayarlı değil — şifre sıfırlama e-postaları GÖNDERİLMEYECEK'
        : 'warning: SMTP_URL ayarlı değil — e-postalar gönderilmez, sunucu konsoluna yazılır (yalnızca geliştirme)',
    );
    return {
      async send(msg) {
        if (cfg.production) log('mail not sent: SMTP_URL missing');
        else log(`[mail → ${msg.to}] ${msg.subject}\n${msg.text}`);
      },
    };
  }
  const transporter = nodemailer.createTransport(config as TransportConfig);
  return {
    async send(msg) {
      await transporter.sendMail({ from: cfg.from, ...msg });
    },
  };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Şifre yenileme e-postası. Jeton URL parçasında (#): yönlendirmelerde ve sunucu loglarında görünmez. */
export function passwordResetEmail({ appUrl, token, name, ttlMinutes }: { appUrl: string; token: string; name: string | null; ttlMinutes: number }) {
  const link = `${appUrl}/app/sifre-yenile#token=${token}`;
  const hello = name ? `Merhaba ${name},` : 'Merhaba,';
  const subject = "Coff'em şifreni yenile";
  const text = [
    hello,
    '',
    "Coff'em hesabın için şifre yenileme isteği aldık. Yeni bir şifre belirlemek için bu bağlantıyı aç:",
    '',
    link,
    '',
    `Bağlantı ${ttlMinutes} dakika geçerli ve yalnızca bir kez kullanılabilir.`,
    'Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez.',
    '',
    "— Coff'em",
  ].join('\n');

  const ivory = '#F5EFE6';
  const muted = '#A89B8C';
  const crema = '#D4AE86';
  const bg = '#0F0D0B';
  const card = '#1A1613';
  const serif = "'Instrument Serif',Georgia,'Times New Roman',serif";
  const sans = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${bg};color:${ivory};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Yeni bir şifre belirlemek için bağlantı ${ttlMinutes} dakika geçerli.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${bg};">
  <tr><td align="center" style="padding:40px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
      <tr><td style="font-family:${serif};font-size:28px;line-height:1;color:${ivory};padding:0 4px 28px;">Coff'em</td></tr>
      <tr><td style="background:${card};border:1px solid #2A241F;border-radius:20px;padding:32px 28px;">
        <p style="margin:0 0 10px;font-family:${sans};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${crema};">Şifremi unuttum</p>
        <h1 style="margin:0 0 20px;font-family:${serif};font-weight:400;font-size:40px;line-height:1;color:${ivory};">Şifreni <em style="color:${crema};">yenileyelim</em></h1>
        <p style="margin:0 0 12px;font-family:${sans};font-size:16px;line-height:25px;color:${ivory};">${esc(hello)}</p>
        <p style="margin:0 0 28px;font-family:${sans};font-size:16px;line-height:25px;color:${ivory};">Coff'em hesabın için şifre yenileme isteği aldık. Yeni bir şifre belirlemek için düğmeye dokun.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="border-radius:999px;background:${crema};">
            <a href="${esc(link)}" style="display:inline-block;padding:15px 30px;font-family:${sans};font-size:16px;font-weight:600;color:${bg};text-decoration:none;border-radius:999px;">Şifremi yenile</a>
          </td>
        </tr></table>
        <p style="margin:28px 0 0;font-family:${sans};font-size:14px;line-height:21px;color:${muted};">Bağlantı <strong style="color:${ivory};font-weight:600;">${ttlMinutes} dakika</strong> geçerli ve yalnızca bir kez kullanılabilir.</p>
        <p style="margin:12px 0 0;font-family:${sans};font-size:14px;line-height:21px;color:${muted};">Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.</p>
      </td></tr>
      <tr><td style="padding:24px 4px 0;font-family:${sans};font-size:12px;line-height:18px;color:${muted};">Düğme çalışmazsa bu adresi tarayıcına yapıştır:<br><a href="${esc(link)}" style="color:${crema};word-break:break-all;">${esc(link)}</a></td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
  return { subject, text, html, link };
}
