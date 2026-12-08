import nodemailer from "nodemailer";

interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const host =
    process.env.SMTP_HOST?.trim() ||
    (user.toLowerCase().endsWith("@gmail.com") ? "smtp.gmail.com" : "");
  const port = Number(process.env.SMTP_PORT || "587");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const from = process.env.MAIL_FROM?.trim() || (user ? `Kumbh Rakshak <${user}>` : "Kumbh Rakshak <kumbhrakshak@gmail.com>");

  return { host, port, secure, user, pass, from };
}

/**
 * Sends a transactional email via Brevo HTTPS API (BREVO_API_KEY),
 * Resend HTTPS API (RESEND_API_KEY), or SMTP via Nodemailer (SMTP_USER & SMTP_PASS).
 * Note: Render Free tier blocks outbound SMTP ports 25/465/587, so HTTPS APIs
 * like Brevo or Resend are recommended on Render Free web services.
 */
export async function sendTransactionalEmail(payload: EmailPayload): Promise<boolean> {
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const { host, port, secure, user, pass, from } = getSmtpConfig();

  if (brevoKey) {
    try {
      const senderEmail = process.env.SMTP_USER?.trim() || "kumbhrakshak@gmail.com";
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Kumbh Rakshak", email: senderEmail },
          to: [{ email: payload.to }],
          subject: payload.subject,
          htmlContent: payload.html,
          textContent: payload.text,
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        console.error("Brevo email delivery failed:", response.status, body);
        return false;
      }
      return true;
    } catch (error) {
      console.error("Brevo email request error:", error);
      return false;
    }
  }

  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.MAIL_FROM?.trim() || "Kumbh Rakshak <onboarding@resend.dev>",
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        console.error("Resend email delivery failed:", response.status, body);
        return false;
      }
      return true;
    } catch (error) {
      console.error("Resend email request error:", error);
      return false;
    }
  }

  if (!host || !user || !pass) {
    console.warn("Email not sent (SMTP_USER / SMTP_PASS or RESEND_API_KEY not configured).");
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
    await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return true;
  } catch (error) {
    console.error("SMTP email delivery failed:", error);
    return false;
  }
}

/**
 * Sends a welcome email to newly registered pilgrims.
 */
export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
  qrId?: string | null;
}): Promise<boolean> {
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.to);
  const safeQr = params.qrId ? escapeHtml(params.qrId) : "Pending";

  const subject = "Welcome to Kumbh Rakshak - Your Pilgrim Account is Ready";
  const text = [
    `Namaste ${params.name},`,
    "",
    "Welcome to Kumbh Rakshak!",
    `Your account (${params.to}) has been created successfully.`,
    `Your Digital Pilgrim QR ID: ${params.qrId || "Available in Dashboard"}`,
    "",
    "You can now access live crowd alerts, lost & found reporting, SOS emergency services, interactive maps, and spiritual schedules.",
    "",
    "Warm regards,",
    "Kumbh Rakshak Team",
    "kumbhrakshak@gmail.com",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #fed7aa; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(90deg, #ea580c, #dc2626); color: #ffffff; padding: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">Kumbh Rakshak</h1>
        <p style="margin: 8px 0 0; opacity: 0.9;">Safe &amp; Sacred Pilgrimage Companion</p>
      </div>
      <div style="padding: 24px; background: #ffffff; color: #1f2937;">
        <h2 style="margin-top: 0; color: #ea580c;">Namaste ${safeName},</h2>
        <p>Welcome to <strong>Kumbh Rakshak</strong>! Your pilgrim account (<strong>${safeEmail}</strong>) has been successfully created.</p>
        <div style="background: #fff7ed; border: 1px solid #fdba74; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <div style="font-size: 13px; color: #9a3412;">Digital Pilgrim QR ID</div>
          <div style="font-size: 20px; font-weight: bold; color: #ea580c; margin-top: 4px;">${safeQr}</div>
        </div>
        <p>You can now sign in to access emergency SOS, lost &amp; found assistance, live crowd updates, maps, and Ujjain spiritual schedules.</p>
        <p style="margin-bottom: 0; color: #6b7280; font-size: 13px;">Support: kumbhrakshak@gmail.com</p>
      </div>
    </div>
  `;

  return sendTransactionalEmail({ to: params.to, subject, text, html });
}

/**
 * Sends a 6-digit 2FA verification OTP to an administrator's email address.
 */
export async function sendAdminOtpEmail(params: {
  to: string;
  name: string;
  otp: string;
}): Promise<boolean> {
  const safeName = escapeHtml(params.name);
  const safeOtp = escapeHtml(params.otp);

  const subject = `${params.otp} is your Kumbh Rakshak Admin Login OTP`;
  const text = [
    `Namaste ${params.name},`,
    "",
    `Your one-time password (OTP) for Kumbh Rakshak Admin Portal login is: ${params.otp}`,
    "This OTP is valid for 5 minutes. Do not share it with anyone.",
    "",
    "Kumbh Rakshak Security",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #fed7aa; border-radius: 12px; overflow: hidden;">
      <div style="background: #ea580c; color: #ffffff; padding: 20px; text-align: center;">
        <h2 style="margin: 0;">Kumbh Rakshak Admin 2FA</h2>
      </div>
      <div style="padding: 24px; background: #ffffff; color: #1f2937;">
        <p>Namaste <strong>${safeName}</strong>,</p>
        <p>Use the following 6-digit OTP to complete your administrator sign-in:</p>
        <div style="background: #fff7ed; border: 2px dashed #ea580c; border-radius: 10px; padding: 18px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #c2410c;">${safeOtp}</span>
        </div>
        <p style="font-size: 13px; color: #6b7280;">This code expires in 5 minutes. If you did not request this login, please ignore this email.</p>
      </div>
    </div>
  `;

  return sendTransactionalEmail({ to: params.to, subject, text, html });
}
