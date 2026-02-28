import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export async function sendPasswordResetEmail(email: string, name: string, resetUrl: string) {
  await transporter.sendMail({
    from: `"Бюджет трекер" <${process.env.GMAIL_USER}>`,
    to: email,
    subject: "Парольді қалпына келтіру — Бюджет трекер",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1e293b; margin-bottom: 8px;">Сәлем, ${name}!</h2>
        <p style="color: #475569; margin-bottom: 24px;">
          Парольді қалпына келтіру сұранысы жіберілді. Төмендегі батырманы басыңыз:
        </p>
        <div style="text-align: center; margin-bottom: 24px;">
          <a href="${resetUrl}" style="display: inline-block; background: #2563eb; color: #fff; text-decoration: none; padding: 12px 32px; border-radius: 12px; font-weight: bold; font-size: 15px;">
            Парольді қалпына келтіру
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">
          Сілтеме 30 минут бойы жарамды. Егер сіз сұраныс жібермеген болсаңыз, бұл хатты елемеңіз.
        </p>
      </div>
    `,
  });
}

export async function sendVerificationCode(email: string, name: string, code: string) {
  await transporter.sendMail({
    from: `"Бюджет трекер" <${process.env.GMAIL_USER}>`,
    to: email,
    subject: "Email расталуы — Бюджет трекер",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1e293b; margin-bottom: 8px;">Сәлем, ${name}!</h2>
        <p style="color: #475569; margin-bottom: 24px;">
          Email растау кодыңыз:
        </p>
        <div style="background: #f1f5f9; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #2563eb;">
            ${code}
          </span>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">
          Код 10 минут бойы жарамды. Егер сіз тіркелмеген болсаңыз, бұл хатты елемеңіз.
        </p>
      </div>
    `,
  });
}
