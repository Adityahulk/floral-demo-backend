import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

export async function sendOtpEmail(to, otp) {
  await transporter.sendMail({
    from: `"Floral Studio" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Your Floral Studio Password Reset OTP",
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fdf8f3;border-radius:16px;">
        <h2 style="font-family:Georgia,serif;color:#3a2416;margin-bottom:8px;">🌸 Password Reset</h2>
        <p style="color:#7a5c4a;margin-bottom:24px;">Use the OTP below to reset your Floral Studio password. It expires in <strong>10 minutes</strong>.</p>
        <div style="background:#4a3728;color:#f5e6d3;font-size:32px;font-weight:bold;letter-spacing:12px;text-align:center;padding:20px;border-radius:12px;margin-bottom:24px;">
          ${otp}
        </div>
        <p style="color:#9c7a62;font-size:13px;">If you didn't request this, ignore this email. Your password won't change.</p>
      </div>
    `,
  });
}

export async function sendSignupOtpEmail(to, otp) {
  await transporter.sendMail({
    from: `"Floral Studio" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Verify your email — Floral Studio",
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fdf8f3;border-radius:16px;">
        <h2 style="font-family:Georgia,serif;color:#3a2416;margin-bottom:8px;">🌸 Verify Your Email</h2>
        <p style="color:#7a5c4a;margin-bottom:24px;">Use the OTP below to verify your email and complete your Floral Studio signup. It expires in <strong>10 minutes</strong>.</p>
        <div style="background:#4a3728;color:#f5e6d3;font-size:32px;font-weight:bold;letter-spacing:12px;text-align:center;padding:20px;border-radius:12px;margin-bottom:24px;">
          ${otp}
        </div>
        <p style="color:#9c7a62;font-size:13px;">If you didn't request this, ignore this email. No account will be created.</p>
      </div>
    `,
  });
}
