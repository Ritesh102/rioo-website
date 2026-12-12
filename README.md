# RIOO website

Agency site for RIOO. Built with Vite, React, Express, and SQLite for the work projects.

## Run locally

```powershell
npm install
npm run seed
npm run dev
```

Open http://localhost:3000/

## Database

Work projects live in SQLite at `data/rioo.sqlite` (created when you run the seed).

Ways to look at it:

1. **API** (with the server running):

```powershell
curl.exe http://localhost:3000/api/projects
curl.exe http://localhost:3000/api/projects/equal-ai
```

2. **Node**:

```powershell
node -e "import db from './server/db.js'; console.log(db.prepare('select slug, title, category from projects').all())"
```

3. **GUI**: open `data/rioo.sqlite` in [DB Browser for SQLite](https://sqlitebrowser.org/).

Reset and reseed:

```powershell
node server/seed.js --force
```

## Production

```powershell
npm run build
$env:NODE_ENV='production'; npm start
```

## Notes

- `.env` is local only and is not committed.
- The sqlite file under `data/` is gitignored; run `npm run seed` after clone.
