# Deployment Checklist — TKM Demo (Vercel)

## Before pushing to GitHub

- [ ] Confirm `.env` and `.env.local` are listed in `.gitignore` (already done)
- [ ] Run `npm run build` locally — build must complete without errors
- [ ] Confirm no API keys appear in `dist/assets/*.js` after the build

## Vercel setup (do this before the first deployment)

1. Import the GitHub repository in the Vercel dashboard
2. Vercel will auto-detect Vite — framework preset should be **Vite**
3. Build command: `npm run build`
4. Output directory: `dist`
5. Go to **Project Settings → Environment Variables** and add:

   | Variable               | Value                  | Environment          |
   |------------------------|------------------------|----------------------|
   | `VITE_OPENAI_API_KEY`  | your OpenAI key        | Production, Preview  |
   | `VITE_GEMINI_API_KEY`  | your Gemini key        | Production, Preview  |

   > These variables must be added **before** triggering the first deployment.
   > Without them the AI features will silently fall back to static responses.

6. Deploy — Vercel will run `npm run build` and serve `dist/`

## Local development

```bash
# Install dependencies
npm install

# Copy template and fill in real keys
cp .env .env.local
# Edit .env.local with your actual API keys

# Start dev server
npm run dev

# Test production build locally
npm run build && npm run preview
```

## Security note

All `VITE_*` environment variables are embedded in the client-side JavaScript bundle
and are visible to anyone who inspects the deployed JS files. For a demo this is
acceptable. For a production system, API calls should be proxied through a backend
so keys are never sent to the browser.
