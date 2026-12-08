import nodemailer from "nodemailer";

interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailResult {
  sent: boolean;
  provider?: string;
  error?: string;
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
  const rawPass = process.env.SMTP_PASS?.trim() || "";
  const pass = user.toLowerCase().endsWith("@gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;
  const host =
    process.env.SMTP_HOST?.trim() ||
    (user.toLowerCase().endsWith("@gmail.com") ? "smtp.gmail.com" : "");
  const port = Number(process.env.SMTP_PORT || "587");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const from = process.env.MAIL_FROM?.trim() || (user ? `Kumbh Rakshak <${user}>` : "Kumbh Rakshak <kumbhrakshak@gmail.com>");

  return { host, port, secure, user, pass, from };
}

/**
 * Sends a transactional email via:
 * 1. Brevo HTTPS API (BREVO_API_KEY)
 * 2. Resend HTTPS API (RESEND_API_KEY)
 * 3. Google Apps Script Web App (GMAIL_SCRIPT_URL) - free Gmail over HTTPS
 * 4. SMTP via Nodemailer (SMTP_USER & SMTP_PASS) - works locally and on paid hosts
 *
 * Note: Render Free web services block outbound SMTP ports 25/465/587, so use
 * BREVO_API_KEY or GMAIL_SCRIPT_URL (HTTPS port 443) for Render Free deployments.
 */
export async function sendTransactionalEmail(payload: EmailPayload): Promise<EmailResult> {
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const gmailScriptUrl = process.env.GMAIL_SCRIPT_URL?.trim();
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
        return { sent: false, provider: "brevo", error: `Brevo error (${response.status})` };
      }
      return { sent: true, provider: "brevo" };
    } catch (error: any) {
      console.error("Brevo email request error:", error);
      return { sent: false, provider: "brevo", error: error?.message || "Brevo request failed" };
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
        return { sent: false, provider: "resend", error: `Resend error (${response.status})` };
      }
      return { sent: true, provider: "resend" };
    } catch (error: any) {
      console.error("Resend email request error:", error);
      return { sent: false, provider: "resend", error: error?.message || "Resend request failed" };
    }
  }

  if (gmailScriptUrl) {
    try {
      const response = await fetch(gmailScriptUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: payload.to,
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        console.error("Gmail script email delivery failed:", response.status, body);
        return { sent: false, provider: "gmail-script", error: `Apps Script error (${response.status})` };
      }
      return { sent: true, provider: "gmail-script" };
    } catch (error: any) {
      console.error("Gmail script request error:", error);
      return { sent: false, provider: "gmail-script", error: error?.message || "Apps Script request failed" };
    }
  }

  if (!host || !user || !pass) {
    console.warn("Email not sent (no SMTP_USER/SMTP_PASS, BREVO_API_KEY, RESEND_API_KEY, or GMAIL_SCRIPT_URL configured).");
    return { sent: false, error: "Email service not configured on server" };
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
    return { sent: true, provider: "smtp" };
  } catch (error: any) {
    console.error("SMTP email delivery failed:", error);
    const msg = error?.code === "ETIMEDOUT" || error?.code === "ECONNREFUSED"
      ? "SMTP port blocked on Render Free tier (use BREVO_API_KEY or GMAIL_SCRIPT_URL over HTTPS)"
      : error?.message || "SMTP delivery failed";
    return { sent: false, provider: "smtp", error: msg };
  }
}

/**
 * Sends a 6-digit 2FA verification OTP to an administrator's email address.
 */
export async function sendAdminOtpEmail(params: {
  to: string;
  name: string;
  otp: string;
}): Promise<EmailResult> {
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
