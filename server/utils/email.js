const nodemailer = require('nodemailer');

/**
 * Sends email via Gmail SMTP if EMAIL_USER/EMAIL_APP_PASSWORD are set in
 * .env. If they're not configured (e.g. during local development before
 * you've set up a sending account), this falls back to just logging the
 * email content to the console — so the reset flow is still fully
 * testable without needing real email credentials, and nothing fails
 * silently.
 */
function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) return null;
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });
}

async function sendPasswordResetEmail(toEmail, resetUrl) {
  const transporter = getTransporter();

  const subject = 'Reset your BidDrive password';
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
      <h2 style="color:#D85A30">BidDrive</h2>
      <p>You requested a password reset. Click the button below to choose a new password. This link expires in 1 hour.</p>
      <p style="margin:24px 0">
        <a href="${resetUrl}" style="background:#D85A30;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Reset Password</a>
      </p>
      <p style="color:#888;font-size:13px">If you didn't request this, you can safely ignore this email.</p>
      <p style="color:#888;font-size:12px">Link not working? Copy this into your browser:<br>${resetUrl}</p>
    </div>`;

  if (!transporter) {
    console.log('\n📧 [DEV MODE — no EMAIL_USER/EMAIL_APP_PASSWORD set in .env]');
    console.log(`   Password reset requested for: ${toEmail}`);
    console.log(`   Reset link: ${resetUrl}\n`);
    return { devMode: true };
  }

  await transporter.sendMail({
    from: `"BidDrive" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject,
    html,
  });
  return { devMode: false };
}

module.exports = { sendPasswordResetEmail };
