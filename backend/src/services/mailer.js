const nodemailer = require('nodemailer');

function createMailer(env) {
  if (!env.SMTP_HOST) {
    return {
      async sendAccountLink() {
        if (env.NODE_ENV === 'production') throw new Error('SMTP must be configured in production');
        console.warn('PhishGuard email delivery is disabled; no account link was issued.');
      }
    };
  }
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined
  });
  return {
    async sendAccountLink(to, kind, token) {
      const path = kind === 'verify' ? '/verify-email' : '/reset-password';
      const link = `${env.APP_BASE_URL}${path}?token=${encodeURIComponent(token)}`;
      await transporter.sendMail({
        from: env.MAIL_FROM,
        to,
        subject: kind === 'verify' ? 'Verify your PhishGuard email' : 'Reset your PhishGuard password',
        text: `Use this link to ${kind === 'verify' ? 'verify your email' : 'reset your password'}: ${link}\nIf you did not request this, ignore this message.`
      });
    }
  };
}

module.exports = { createMailer };
