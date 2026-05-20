# Lou'rzy — Complete GitHub & Deployment Guide

Follow these steps IN ORDER. Takes about 45 minutes total.

---

## PART 1 — GitHub (15 min)

### Step 1: Install Git
Download from git-scm.com if not installed.
Verify: `git --version`

### Step 2: Create GitHub account
Go to github.com → Sign up (free).

### Step 3: Create two repositories on GitHub

Go to github.com → click the + icon → New repository:

**Repo 1 — Frontend:**
- Name: `lourzy`
- Description: `Lou'rzy streetwear — frontend`
- Visibility: Public (or Private)
- Do NOT tick "Add a README" (we already have one)
- Click Create repository

**Repo 2 — Backend:**
- Name: `lourzy-backend`
- Description: `Lou'rzy streetwear — backend API`
- Visibility: **Private** (contains sensitive config)
- Do NOT tick "Add a README"
- Click Create repository

### Step 4: Push the frontend to GitHub

Open your terminal (or VS Code terminal) in the `lourzy` folder:

```bash
cd path/to/lourzy

git init
git add .
git commit -m "Initial commit — Lou'rzy frontend"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lourzy.git
git push -u origin main
```

Replace YOUR_USERNAME with your GitHub username.

### Step 5: Push the backend to GitHub

```bash
cd path/to/lourzy-backend

git init
git add .
git commit -m "Initial commit — Lou'rzy backend"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lourzy-backend.git
git push -u origin main
```

---

## PART 2 — Supabase database (10 min)

### Step 6: Create Supabase project
1. Go to supabase.com → Sign up free
2. Click New project
3. Name: `lourzy`
4. Database password: generate a strong one and save it
5. Region: `ap-southeast-1` (Singapore — closest to SA)
6. Click Create new project — wait ~2 minutes

### Step 7: Run the database schema
1. In your Supabase project → click SQL Editor (left sidebar)
2. Click New query
3. Open `lourzy-backend/supabase/schema.sql` on your computer
4. Copy the entire contents → paste into the SQL editor → click Run
5. Click New query again
6. Open `lourzy-backend/supabase/helpers.sql`
7. Copy the entire contents → paste → click Run

### Step 8: Get your Supabase keys
Go to Settings → API:
- Copy `Project URL` → you'll need this as `SUPABASE_URL`
- Copy `anon public` key → `SUPABASE_ANON_KEY`
- Copy `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

⚠️ Keep the service_role key secret — never put it in frontend code.

---

## PART 3 — SendGrid email (5 min)

### Step 9: Set up SendGrid
1. Go to sendgrid.com → Create account (free — 100 emails/day)
2. Complete email verification
3. Go to Settings → API Keys → Create API Key
4. Name: `lourzy` → Full Access → Create & View
5. Copy the key (starts with SG.) → save it as `SENDGRID_API_KEY`
6. Go to Settings → Sender Authentication
7. Click Verify a Single Sender → fill in your details → verify

---

## PART 4 — Deploy backend to Railway (10 min)

### Step 10: Create Railway account
Go to railway.app → Login with GitHub (free — $5 credit/month, plenty for small stores).

### Step 11: Deploy backend
1. Click New Project → Deploy from GitHub repo
2. Select your `lourzy-backend` repository
3. Railway auto-detects Node.js — click Deploy

### Step 12: Add environment variables to Railway
Click your service → Variables tab → Add the following one by one:

```
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://lourzy.vercel.app    ← update after Step 16

SUPABASE_URL=https://xxxx.supabase.co     ← from Step 8
SUPABASE_ANON_KEY=eyJ...                  ← from Step 8
SUPABASE_SERVICE_ROLE_KEY=eyJ...          ← from Step 8

JWT_SECRET=                               ← run: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_EXPIRES_IN=7d

SENDGRID_API_KEY=SG.xxx                   ← from Step 9
EMAIL_FROM=hello@lourzy.com
EMAIL_FROM_NAME=Lou'rzy

PAYFAST_MERCHANT_ID=                      ← from PayFast account
PAYFAST_MERCHANT_KEY=                     ← from PayFast account
PAYFAST_PASSPHRASE=                       ← from PayFast account
PAYFAST_URL=https://sandbox.payfast.co.za/eng/process

BCRYPT_ROUNDS=12
OTP_EXPIRY_MINUTES=10
MAX_LOGIN_ATTEMPTS=5
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

### Step 13: Get your Railway URL
Click your service → Settings → Domains → Generate Domain.
Copy the URL (e.g. `https://lourzy-backend-production.up.railway.app`).

### Step 14: Verify backend is live
Open your Railway URL + `/health` in a browser:
```
https://your-railway-url.up.railway.app/health
```
You should see: `{"status":"ok","service":"Lou'rzy API",...}`

### Step 15: Set up Railway webhook for auto-deploy
Settings → Webhooks → copy the Deploy Webhook URL.
Go to your GitHub `lourzy-backend` repo → Settings → Secrets → Actions:
- Add secret: `RAILWAY_WEBHOOK_URL` = the webhook URL

---

## PART 5 — Deploy frontend to Vercel (5 min)

### Step 16: Deploy to Vercel
1. Go to vercel.com → Sign up with GitHub (free)
2. Click New Project → Import `lourzy` (your frontend repo)
3. Framework Preset: Vite (auto-detected)
4. Environment Variables — add:
   ```
   VITE_API_URL=https://your-railway-url.up.railway.app
   ```
5. Click Deploy

### Step 17: Get your Vercel URL
After deploy: copy your Vercel URL (e.g. `https://lourzy.vercel.app`).

### Step 18: Update backend FRONTEND_URL
Go to Railway → your backend service → Variables:
Update `FRONTEND_URL` to your Vercel URL.

Railway will automatically redeploy.

### Step 19: Add GitHub secrets for frontend auto-deploy
In your GitHub `lourzy` repo → Settings → Secrets → Actions → New secret:

Get these from Vercel:
- `VERCEL_TOKEN` → vercel.com → Account Settings → Tokens → Create
- `VERCEL_ORG_ID` → vercel.com → Account Settings → copy your Team ID
- `VERCEL_PROJECT_ID` → your Vercel project → Settings → copy Project ID
- `VITE_API_URL` → your Railway backend URL

---

## PART 6 — Go live checklist

### Step 20: Test the full flow
1. Open your Vercel URL
2. Register a new account → check your email for the OTP code
3. Enter the OTP → verify your account
4. Browse products → add to cart
5. Go to cart → place order (goes to PayFast sandbox)
6. Login as admin → admin@lourzy.com / Admin@2025!
7. Check the admin dashboard shows your order

### Step 21: Connect your domain (optional)
1. Go to Vercel → your project → Settings → Domains
2. Add your domain (e.g. `lourzy.com`)
3. Update your domain's DNS records as instructed by Vercel
4. Vercel handles the SSL certificate automatically

### Step 22: Switch PayFast to production
When ready to accept real payments:
In Railway → update `PAYFAST_URL`:
```
PAYFAST_URL=https://www.payfast.co.za/eng/process
```

---

## Daily workflow (making changes)

After your initial setup, updating the site is just:

```bash
# Make your changes locally, then:
git add .
git commit -m "describe your change"
git push
```

GitHub Actions automatically:
- Builds and deploys the frontend to Vercel
- Triggers a redeploy of the backend on Railway

---

## Troubleshooting

**OTP emails not arriving:**
- Check SendGrid dashboard → Activity → see if emails are being sent
- Verify your sender email in SendGrid → Settings → Sender Authentication
- Check spam folder

**Backend not connecting to Supabase:**
- Double-check your SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Railway
- Make sure you ran BOTH schema.sql and helpers.sql in Supabase

**CORS errors in browser:**
- Make sure FRONTEND_URL in Railway exactly matches your Vercel URL (no trailing slash)

**Build failing on Vercel:**
- Check the build logs in Vercel dashboard
- Make sure VITE_API_URL is set in Vercel environment variables

**Admin login not working:**
- Make sure helpers.sql ran successfully in Supabase (it seeds the admin account)
- Default: admin@lourzy.com / Admin@2025! — change this after first login!

---

## Support
- Supabase docs: supabase.com/docs
- Railway docs: docs.railway.app
- Vercel docs: vercel.com/docs
- PayFast docs: developers.payfast.co.za
