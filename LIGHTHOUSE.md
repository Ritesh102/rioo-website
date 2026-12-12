# Mobile Lighthouse

Scores below are for the production build (`NODE_ENV=production`). Do not score the Vite/dev server.

## Latest scores

Measured against `http://localhost:3000` in production mode:

| Page | Performance | Accessibility | Best Practices | SEO |
|------|-------------|---------------|----------------|-----|
| `/` | 94 | 95 | 100 | 92 |
| `/work` | 94 | 100 | 100 | 92 |

## Chrome DevTools

1. Open the live site (or `http://localhost:3000` with `NODE_ENV=production`).
2. Open DevTools → Lighthouse.
3. Mode: Navigation. Device: Mobile.
4. Analyze page load on `/`, then again on `/work`.

## CLI

```powershell
cd "C:\Users\rites\Desktop\rioo website"
$env:NODE_ENV='production'; npm start

npx lighthouse http://localhost:3000/ --form-factor=mobile --screenEmulation.mobile
npx lighthouse http://localhost:3000/work --form-factor=mobile --screenEmulation.mobile
```

## PageSpeed Insights

Paste the public URL into https://pagespeed.web.dev/ and read the Mobile column.
