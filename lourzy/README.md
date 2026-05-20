# LOU'RZY — Frontend

Bold unisex streetwear from Durban. React + Vite storefront.

## Tech stack
- React 18 + Vite
- React Router v6
- CSS Modules
- Lucide React icons

## Pages
| Route | Description |
|---|---|
| `/` | Homepage |
| `/shop` | Product catalogue |
| `/product/:id` | Product detail |
| `/cart` | Cart + PayFast checkout |
| `/register` | Registration + OTP verification |
| `/login` | Login |
| `/account` | Customer dashboard |
| `/admin` | Admin portal (admin role only) |
| `/about` | Brand story |
| `/popia` | POPIA notice |
| `/privacy` | Privacy policy |
| `/size-guide` | Size guide |

## Local development

```bash
# 1. Install
npm install

# 2. Set environment
cp .env.example .env.local
# Edit .env.local → set VITE_API_URL=http://localhost:3001

# 3. Start (backend must also be running)
npm run dev
```

Open http://localhost:5173

## Build for production

```bash
npm run build
# Output in dist/ — deploy to Vercel
```

## Deploy to Vercel (free)

### Option A — Vercel CLI (fastest)
```bash
npm i -g vercel
vercel
# Follow prompts → select project → done
```

### Option B — GitHub (automatic deploys)
1. Push this repo to GitHub
2. Go to vercel.com → New Project → Import from GitHub
3. Set environment variable: `VITE_API_URL` = your Railway backend URL
4. Deploy → every push to `main` auto-deploys

## Environment variables
| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `https://lourzy-api.up.railway.app` |

## Connecting to backend
All API calls go through `src/utils/api.js`. The `VITE_API_URL` env var
controls which backend is used. JWT tokens are stored in `sessionStorage`.
