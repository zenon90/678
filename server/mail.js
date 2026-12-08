import nodemailer from 'nodemailer';

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transport = null;
function getTransport() {
  if (transport) return transport;
  const port = Number(process.env.SMTP_PORT || 465);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transport;
}

export async function sendVerificationCode(to, code, purpose) {
  if (!mailConfigured()) return { delivered: false, reason: 'smtp_not_configured' };
  const title = purpose === 'reset' ? 'إعادة تعيين كلمة المرور' : 'رمز التحقق';
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject: `Zenon — ${title}`,
      text: `رمز التحقق الخاص بك في Zenon هو: ${code}\nصلاحية الرمز 10 دقائق.`,
      html: `<div style="font-family:system-ui,sans-serif;background:#0b0413;color:#efe6ff;padding:28px;border-radius:18px">
        <h2 style="color:#c084fc;margin:0 0 12px">Zenon</h2>
        <p style="margin:0 0 18px">${title}</p>
        <p style="font-size:30px;letter-spacing:8px;font-weight:700;color:#e9d5ff">${code}</p>
        <p style="color:#a78bfa;margin:18px 0 0;font-size:13px">صلاحية الرمز 10 دقائق. إن لم تطلب هذا الرمز فتجاهل الرسالة.</p>
      </div>`
    });
    return { delivered: true };
  } catch (err) {
    console.error('[mail] send failed:', err.message);
    return { delivered: false, reason: 'smtp_failed' };
  }
}
