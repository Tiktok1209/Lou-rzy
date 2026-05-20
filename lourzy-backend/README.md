# LOU'RZY — Backend & Supabase Integration

Node.js + Express + Supabase backend for the Lou'rzy e-commerce platform.

---

## Stack

| Layer | Technology | Cost |
|---|---|---|
| Runtime | Node.js 18+ | Free |
| Framework | Express.js | Free |
| Database | Supabase (PostgreSQL) | Free up to 500MB |
| Auth tokens | JWT (jsonwebtoken) | Free |
| Password hashing | bcryptjs (server-side) | Free |
| Email / OTP | Nodemailer + SendGrid | Free (100/day) |
| SMS OTP | Twilio (optional) | ~R0.20/SMS |
| Payments | PayFast | 3.5% per transaction |
| Hosting | Railway or Render | Free tier |

---

## Project structure

```
lourzy-backend/
├── src/
│   ├── index.js                  ← Express server entry point
│   ├── routes/
│   │   ├── auth.js               ← Register, login, OTP verify
│   │   ├── users.js              ← Profile, orders, POPIA rights
│   │   ├── products.js           ← Product listing + admin CRUD
│   │   ├── orders.js             ← Create orders, PayFast ITN
│   │   └── admin.js              ← Dashboard, users, audit log
│   ├── middleware/
│   │   ├── auth.js               ← JWT verify, requireAdmin
│   │   ├── validate.js           ← Joi request validation
│   │   └── audit.js              ← POPIA audit logging
│   ├── services/
│   │   ├── email.js              ← SendGrid OTP + transactional emails
│   │   └── payfast.js            ← PayFast payment payload + ITN verify
│   └── utils/
│       ├── supabase.js           ← Supabase client singleton
│       └── api-client.js         ← Copy to frontend: src/utils/api.js
├── supabase/
│   ├── schema.sql                ← Full DB schema — run first
│   └── helpers.sql               ← Functions + admin seed — run second
├── .env.example                  ← Copy to .env and fill in values
└── README.md
```

---

## Step 1 — Set up Supabase (10 minutes)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New project** → name it `lourzy` → choose a strong DB password → select region closest to South Africa (e.g. `ap-southeast-1`)
3. Wait ~2 minutes for the project to provision
4. Go to **SQL Editor** → click **New query**
5. Paste the contents of `supabase/schema.sql` → click **Run**
6. Paste the contents of `supabase/helpers.sql` → click **Run**
7. Go to **Settings → API** and copy:
   - `Project URL` → `SUPABASE_URL`
   - `anon public` key → `SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**keep this secret**)

---

## Step 2 — Set up SendGrid email (5 minutes)

1. Go to [sendgrid.com](https://sendgrid.com) → sign up free
2. Go to **Settings → API Keys → Create API Key**
3. Give it **Full Access** → copy the key → paste into `SENDGRID_API_KEY`
4. Go to **Settings → Sender Authentication** → verify your sender domain or email
5. Set `EMAIL_FROM` to your verified sender email (e.g. `hello@lourzy.com`)

---

## Step 3 — Set up PayFast (15 minutes)

1. Go to [payfast.co.za](https://payfast.co.za) → sign up for a merchant account
2. Once approved, go to **Integration → Merchant Details** and copy:
   - Merchant ID → `PAYFAST_MERCHANT_ID`
   - Merchant Key → `PAYFAST_MERCHANT_KEY`
3. Set a Passphrase in your PayFast account settings → `PAYFAST_PASSPHRASE`
4. For testing, use sandbox: `PAYFAST_URL=https://sandbox.payfast.co.za/eng/process`
5. For production: `PAYFAST_URL=https://www.payfast.co.za/eng/process`

**Test cards (sandbox):**
- Visa: `4000 0000 0000 0002`
- Mastercard: `5200 0000 0000 0007`
- EFT: Use any SA bank credentials in sandbox

---

## Step 4 — Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your values from steps 1–3, then:

```bash
# Generate a strong JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Paste the output into `JWT_SECRET`.

---

## Step 5 — Run locally

```bash
npm install
npm run dev
```

Server starts on `http://localhost:3001`.

Test it:
```bash
curl http://localhost:3001/health
```

---

## Step 6 — Connect the frontend

Copy `src/utils/api-client.js` to your frontend project as `src/utils/api.js`.

Add to your frontend `.env`:
```env
VITE_API_URL=http://localhost:3001
```

Then update `src/context/AppContext.jsx` to use the API client instead of localStorage:

**Register:**
```js
import { authAPI, token } from '../utils/api'

// In handleRegister:
const result = await authAPI.register(form)
// result.email is returned — proceed to OTP step

// In handleVerify:
const result = await authAPI.verifyOTP(pendingEmail, otp.join(''))
token.set(result.token)  // store JWT
```

**Login:**
```js
const result = await authAPI.login(form.email, form.password)
token.set(result.token)
setUser(result.user)
```

**Products:**
```js
import { productsAPI } from '../utils/api'
const { products } = await productsAPI.list({ category: 'Tops', sort: 'price_asc' })
```

**Checkout flow with PayFast:**
```js
import { ordersAPI } from '../utils/api'

const { order, payment } = await ordersAPI.create({
  items: cartItems.map(i => ({
    productId: i.product.id,
    size: i.size,
    qty: i.qty,
  })),
  shippingAddress: { street, city, province, postcode },
})

// Redirect to PayFast:
// Create a hidden form and submit it with payment.form_fields
const form = document.createElement('form')
form.method = 'POST'
form.action = payment.payfast_url
for (const { key, value } of payment.form_fields) {
  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = key
  input.value = value
  form.appendChild(input)
}
document.body.appendChild(form)
form.submit()
```

---

## Step 7 — Deploy to Railway (free, 5 minutes)

1. Push your backend to a GitHub repo
2. Go to [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**
3. Select your backend repo
4. Go to **Variables** → add all your `.env` values
5. Railway auto-detects Node.js and runs `npm start`
6. Copy your Railway URL (e.g. `https://lourzy-api.up.railway.app`)
7. Update `FRONTEND_URL` in Railway vars to your Vercel frontend URL
8. Update `VITE_API_URL` in your Vercel frontend to your Railway URL

---

## API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | None | Register + send OTP |
| POST | `/api/auth/verify-otp` | None | Verify OTP → get JWT |
| POST | `/api/auth/resend-otp` | None | Resend OTP |
| POST | `/api/auth/login` | None | Login → get JWT |
| POST | `/api/auth/forgot-password` | None | Send reset email |
| GET | `/api/auth/me` | JWT | Get current user |

### Users
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/users/profile` | JWT | Get profile |
| PATCH | `/api/users/profile` | JWT | Update profile |
| GET | `/api/users/orders` | JWT | My order history |
| POST | `/api/users/data-requests` | JWT | POPIA data request |
| GET | `/api/users/data-export` | JWT | Export all my data |
| DELETE | `/api/users/account` | JWT | Delete account |
| PATCH | `/api/users/consent` | JWT | Update marketing consent |

### Products
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/products` | None | List active products |
| GET | `/api/products/:id` | None | Single product |
| GET | `/api/products/admin/all` | Admin | All incl. hidden |
| POST | `/api/products` | Admin | Create product |
| PATCH | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Soft delete |

### Orders
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/orders` | JWT | Create order + PayFast payload |
| GET | `/api/orders/:id` | JWT | Get order |
| GET | `/api/orders` | Admin | All orders |
| PATCH | `/api/orders/:id/status` | Admin | Update status |
| POST | `/api/orders/payments/notify` | None | PayFast ITN webhook |

### Admin
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | Admin | Dashboard stats |
| GET | `/api/admin/users` | Admin | All customers |
| DELETE | `/api/admin/users/:id` | Admin | Remove user |
| GET | `/api/admin/data-requests` | Admin | POPIA requests |
| PATCH | `/api/admin/data-requests/:id` | Admin | Update request status |
| GET | `/api/admin/audit-log` | Admin | Full audit log |

---

## POPIA compliance checklist

- [x] Explicit consent captured and timestamped on registration
- [x] Marketing consent is separate and optional
- [x] Full POPIA notice page at `/popia`
- [x] Customers can export all their data (`GET /api/users/data-export`)
- [x] Customers can submit data access, correction, deletion requests
- [x] All requests trigger a confirmation email within minutes
- [x] Admin must respond within 30 days (tracked via `data_requests` table)
- [x] Passwords are bcrypt-hashed with cost factor 12 (never stored in plain text)
- [x] Full audit log of all sensitive actions
- [x] Account deletion anonymises data, preserves order history
- [x] Information Officer email: admin@lourzy.com

---

## Security features

- **bcrypt** password hashing (cost 12) — server-side only
- **JWT** stateless sessions with configurable expiry
- **Account lockout** after 5 failed login attempts (15-minute lock)
- **OTP expiry** — codes expire in 10 minutes, max 5 attempts
- **Rate limiting** — global 100/15min, auth endpoints 10/15min
- **Helmet.js** — secure HTTP headers
- **Joi validation** — all inputs validated and sanitised
- **Row Level Security** — Supabase RLS enabled on all tables
- **Audit logging** — all sensitive actions logged with IP + user agent
- **PayFast signature verification** — ITN notifications cryptographically verified
