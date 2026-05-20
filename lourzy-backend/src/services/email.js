import nodemailer from 'nodemailer'
import 'dotenv/config'

// ── Transporter ────────────────────────────────────────────────
// Uses SendGrid's SMTP relay. Sign up free at sendgrid.com
// Free tier: 100 emails/day forever
const transporter = nodemailer.createTransport({
  host: 'smtp.sendgrid.net',
  port: 587,
  secure: false,
  auth: {
    user: 'apikey',                         // always literally 'apikey'
    pass: process.env.SENDGRID_API_KEY,     // your SendGrid API key
  },
})

const FROM = `"${process.env.EMAIL_FROM_NAME || "Lou'rzy"}" <${process.env.EMAIL_FROM || 'hello@lourzy.com'}>`

// ── Templates ──────────────────────────────────────────────────
function baseTemplate(content) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lou'rzy</title>
  <style>
    body { margin: 0; padding: 0; background: #080808; font-family: 'DM Sans', Arial, sans-serif; }
    .wrap { max-width: 560px; margin: 0 auto; padding: 40px 20px; }
    .logo { font-size: 28px; letter-spacing: 6px; color: #f0ede8; margin-bottom: 32px; display: block; }
    .card { background: #111111; border: 1px solid #2a2a2a; border-radius: 8px; padding: 32px; }
    .title { font-size: 22px; color: #f0ede8; margin: 0 0 12px; }
    .body { font-size: 14px; color: #888; line-height: 1.7; margin: 0 0 24px; }
    .otp { font-size: 40px; letter-spacing: 12px; color: #c8ff00; font-weight: 700;
           text-align: center; padding: 24px; background: rgba(200,255,0,0.08);
           border: 1px solid rgba(200,255,0,0.2); border-radius: 6px; margin: 24px 0; }
    .btn { display: inline-block; background: #c8ff00; color: #0a1a00; padding: 12px 28px;
           border-radius: 4px; font-weight: 600; font-size: 13px; letter-spacing: 1.5px;
           text-transform: uppercase; text-decoration: none; }
    .divider { border: none; border-top: 1px solid #2a2a2a; margin: 24px 0; }
    .footer { font-size: 11px; color: #555; margin-top: 24px; line-height: 1.6; text-align: center; }
    .footer a { color: #888; }
    .order-table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 16px 0; }
    .order-table th { text-align: left; color: #555; font-size: 10px; letter-spacing: 1.5px;
                      text-transform: uppercase; padding: 8px 0; border-bottom: 1px solid #2a2a2a; }
    .order-table td { padding: 10px 0; color: #bbb; border-bottom: 1px solid #1a1a1a; }
    .order-table .total td { color: #f0ede8; font-weight: 600; border-top: 1px solid #2a2a2a; }
  </style>
</head>
<body>
  <div class="wrap">
    <span class="logo">LOU'RZY</span>
    <div class="card">
      ${content}
    </div>
    <div class="footer">
      &copy; 2025 Lou'rzy · Durban, KwaZulu-Natal, South Africa<br/>
      <a href="${process.env.FRONTEND_URL}/popia">POPIA notice</a> ·
      <a href="${process.env.FRONTEND_URL}/privacy">Privacy policy</a> ·
      <a href="mailto:hello@lourzy.com">hello@lourzy.com</a>
    </div>
  </div>
</body>
</html>`
}

// ── Email functions ────────────────────────────────────────────

export async function sendOTPEmail(email, firstName, otp) {
  const html = baseTemplate(`
    <h2 class="title">Verify your account</h2>
    <p class="body">Hi ${firstName}, enter this code to activate your Lou'rzy account. It expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.</p>
    <div class="otp">${otp}</div>
    <p class="body" style="font-size:12px; color: #555;">
      If you didn't create a Lou'rzy account, you can safely ignore this email.
    </p>
  `)

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `${otp} is your Lou'rzy verification code`,
    html,
    text: `Your Lou'rzy verification code is: ${otp}. It expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.`,
  })
}

export async function sendOrderConfirmation(email, firstName, order, items) {
  const itemRows = items.map(i => `
    <tr>
      <td>${i.name} <span style="color:#555">(${i.size})</span></td>
      <td style="text-align:right">×${i.qty}</td>
      <td style="text-align:right">R ${(i.price * i.qty / 100).toFixed(2)}</td>
    </tr>
  `).join('')

  const html = baseTemplate(`
    <h2 class="title">Order confirmed ✓</h2>
    <p class="body">
      Hi ${firstName}, your order <strong style="color:#f0ede8">${order.id}</strong> has been received.
      Since your pieces are made to order, allow <strong style="color:#c8ff00">7–10 business days</strong> before dispatch.
    </p>
    <table class="order-table">
      <thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Price</th></tr></thead>
      <tbody>${itemRows}</tbody>
      <tr>
        <td colspan="2" style="color:#555; padding:8px 0; border-bottom:none">Shipping</td>
        <td style="text-align:right; color:#bbb; padding:8px 0; border-bottom:none">
          ${order.shipping === 0 ? 'Free' : `R ${(order.shipping / 100).toFixed(2)}`}
        </td>
      </tr>
      <tr class="total">
        <td colspan="2" style="padding:10px 0;">Total</td>
        <td style="text-align:right; padding:10px 0; color:#c8ff00">R ${(order.total / 100).toFixed(2)}</td>
      </tr>
    </table>
    <hr class="divider" />
    <p class="body" style="font-size:13px;">
      We'll email you again when your order ships with tracking information.
      Questions? Reply to this email or contact us at <a href="mailto:hello@lourzy.com" style="color:#888">hello@lourzy.com</a>.
    </p>
    <a href="${process.env.FRONTEND_URL}/account" class="btn">View my orders</a>
  `)

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `Order confirmed — ${order.id} · Lou'rzy`,
    html,
    text: `Order ${order.id} confirmed. Total: R ${(order.total / 100).toFixed(2)}. Allow 7-10 business days.`,
  })
}

export async function sendShippingUpdate(email, firstName, order, trackingNumber) {
  const html = baseTemplate(`
    <h2 class="title">Your order is on its way</h2>
    <p class="body">
      Hi ${firstName}, your Lou'rzy order <strong style="color:#f0ede8">${order.id}</strong> has been dispatched.
    </p>
    ${trackingNumber ? `
    <div style="background:#1a1a1a; border:1px solid #2a2a2a; border-radius:6px; padding:20px; margin:20px 0; text-align:center;">
      <div style="font-size:11px; letter-spacing:2px; color:#555; margin-bottom:8px;">TRACKING NUMBER</div>
      <div style="font-size:20px; font-family:monospace; color:#c8ff00; letter-spacing:4px;">${trackingNumber}</div>
    </div>` : ''}
    <p class="body">Allow 2–5 business days for delivery within South Africa.</p>
    <a href="${process.env.FRONTEND_URL}/account" class="btn">Track my order</a>
  `)

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `Your order is on its way — ${order.id} · Lou'rzy`,
    html,
    text: `Your Lou'rzy order ${order.id} has shipped. Tracking: ${trackingNumber || 'N/A'}.`,
  })
}

export async function sendPasswordResetEmail(email, firstName, resetToken) {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`

  const html = baseTemplate(`
    <h2 class="title">Reset your password</h2>
    <p class="body">Hi ${firstName}, click the button below to reset your Lou'rzy password. This link expires in 1 hour.</p>
    <a href="${resetUrl}" class="btn" style="display:block; text-align:center; margin:24px 0;">Reset password</a>
    <p class="body" style="font-size:12px; color:#555;">
      Or copy this URL: <span style="color:#888; word-break:break-all;">${resetUrl}</span>
    </p>
    <p class="body" style="font-size:12px; color:#555;">
      If you didn't request a password reset, ignore this email. Your password will not change.
    </p>
  `)

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `Reset your Lou'rzy password`,
    html,
    text: `Reset your password: ${resetUrl}`,
  })
}

export async function sendDataRequestConfirmation(email, firstName, requestType) {
  const typeLabels = {
    access: 'data access request',
    correction: 'data correction request',
    deletion: 'account deletion request',
    restriction: 'processing restriction request',
    objection: 'processing objection',
  }

  const html = baseTemplate(`
    <h2 class="title">We received your ${typeLabels[requestType] || 'request'}</h2>
    <p class="body">
      Hi ${firstName}, we've received your <strong style="color:#f0ede8">${typeLabels[requestType]}</strong>
      under the Protection of Personal Information Act (POPIA).
    </p>
    <div style="background:#1a1a1a; border-left:3px solid #c8ff00; padding:16px 20px; margin:20px 0; font-size:13px; color:#888; line-height:1.7;">
      We are required to respond within <strong style="color:#f0ede8">30 days</strong>.
      Our Information Officer will contact you at this email address.
    </div>
    <p class="body">
      For urgent queries, contact us at
      <a href="mailto:admin@lourzy.com" style="color:#888">admin@lourzy.com</a>.
    </p>
  `)

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `POPIA request received — Lou'rzy`,
    html,
    text: `We received your ${typeLabels[requestType]}. We'll respond within 30 days per POPIA.`,
  })
}

// Verify SMTP connection on startup
export async function verifyEmailConnection() {
  try {
    await transporter.verify()
    console.log('✓ Email service connected (SendGrid SMTP)')
  } catch (err) {
    console.warn('⚠ Email service not connected:', err.message)
    console.warn('  Set SENDGRID_API_KEY in .env to enable emails')
  }
}
