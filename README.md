# statify

A premium Spotify analytics experience with shareable music personality cards.

## Features

- Spotify OAuth with NextAuth
- Overview dashboard with time range switching
- Top tracks and artists with search + ranking
- Listening heatmap + mood and genre analysis
- Shareable 1080x1080 music DNA card export
- Dark, glassmorphism UI tuned for screenshots

## Tech Stack

- Next.js 16 (App Router)
- NextAuth.js (Spotify OAuth)
- TypeScript
- Tailwind CSS + shadcn/ui
- Recharts
- html2canvas

## Setup

### 1) Install dependencies

```bash
pnpm install
```

### 2) Configure environment

Create `.env.local`:

```
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
NEXTAUTH_SECRET=your_generated_secret
NEXTAUTH_URL=http://localhost:3000
```

### 3) Start the app

```bash
pnpm dev
```

Open http://localhost:3000

## Screenshot

![Dashboard Screenshot](docs/screenshot.png)

---

Replace `docs/screenshot.png` with your final UI capture.
