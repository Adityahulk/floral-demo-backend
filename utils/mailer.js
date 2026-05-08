import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

// Theme palette — kept here as plain hex because email clients don't support CSS variables.
// Mirrors frontend src/theme/colors.js — keep these in sync.
const COLORS = {
  sage:     "#A3B18A",
  beige:    "#F5F1E8",
  olive:    "#5F6F52",
  charcoal: "#2E2E2E",
  border:   "#E5E0D5",
};

function otpEmailHtml({ title, intro, otp, footer }) {
  return `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:${COLORS.beige};border-radius:16px;border:1px solid ${COLORS.border};">
      <h2 style="font-family:Georgia,serif;color:${COLORS.charcoal};margin-bottom:8px;">🌿 ${title}</h2>
      <p style="color:${COLORS.olive};margin-bottom:24px;line-height:1.5;">${intro}</p>
      <div style="background:${COLORS.charcoal};color:${COLORS.beige};font-size:32px;font-weight:bold;letter-spacing:12px;text-align:center;padding:20px;border-radius:12px;margin-bottom:24px;">
        ${otp}
      </div>
      <p style="color:${COLORS.olive};font-size:13px;">${footer}</p>
      <hr style="border:none;border-top:1px solid ${COLORS.border};margin:24px 0 16px;" />
      <p style="color:${COLORS.sage};font-size:12px;text-align:center;margin:0;">— The Floral Studio · Plants & Planters · Surat</p>
    </div>
  `;
}

export async function sendOtpEmail(to, otp) {
  await transporter.sendMail({
    from: `"The Floral Studio" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Your The Floral Studio Password Reset OTP",
    html: otpEmailHtml({
      title:  "Password Reset",
      intro:  "Use the OTP below to reset your The Floral Studio password. It expires in <strong>10 minutes</strong>.",
      otp,
      footer: "If you didn't request this, ignore this email. Your password won't change.",
    }),
  });
}

export async function sendSignupOtpEmail(to, otp) {
  await transporter.sendMail({
    from: `"The Floral Studio" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Verify your email — The Floral Studio",
    html: otpEmailHtml({
      title:  "Verify Your Email",
      intro:  "Use the OTP below to verify your email and complete your The Floral Studio signup. It expires in <strong>10 minutes</strong>.",
      otp,
      footer: "If you didn't request this, ignore this email. No account will be created.",
    }),
  });
}
