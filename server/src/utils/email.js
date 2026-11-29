// Email utility - uses nodemailer if credentials are configured
// Falls back to console logging in development

const sendEmail = async ({ to, subject, html }) => {
  if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_USER) {
    console.log('\n📧 EMAIL (dev mode - no SMTP configured):');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${html}\n`);
    return;
  }

  try {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.default.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'ChatBuddy <noreply@chatbuddy.app>',
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error('Email send failed:', err.message);
    // Don't throw — email failure shouldn't crash the app
  }
};

export const sendPasswordResetEmail = async (email, resetUrl, displayName) => {
  await sendEmail({
    to: email,
    subject: 'ChatBuddy - Reset Your Password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0B141A; color: #E9EDEF; padding: 40px; border-radius: 12px;">
        <h1 style="color: #00A884; margin-bottom: 8px;">ChatBuddy</h1>
        <h2 style="margin-bottom: 24px;">Reset Your Password</h2>
        <p>Hi ${displayName},</p>
        <p>You requested a password reset. Click the button below to set a new password.</p>
        <p>This link expires in <strong>1 hour</strong>.</p>
        <a href="${resetUrl}" style="display: inline-block; background: #00A884; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 24px 0;">
          Reset Password
        </a>
        <p style="color: #8696A0; font-size: 13px;">If you didn't request this, ignore this email.</p>
        <p style="color: #8696A0; font-size: 13px;">Link: ${resetUrl}</p>
      </div>
    `,
  });
};

export default sendEmail;
