# Allergen Scanner

A React Native mobile app that uses AI to scan food ingredient labels and flag allergens that are dangerous for you. Point your camera at any ingredient list, and the app tells you whether it's safe to eat based on your personal allergen profile.

## What it does

- **Scan labels** — take a photo or pick one from your library; AI reads the ingredients and checks them against your list
- **Detect hidden sources** — flags non-obvious allergen sources (e.g. Casein → Dairy, Semolina → Gluten)
- **Manage your allergens** — add allergens manually, or photograph a doctor's allergy report and let AI extract the list for you
- **Safe/unsafe verdict** — clear Buy / Do Not Buy recommendation with a reason

## Tech stack

- [Expo](https://expo.dev) (React Native, expo-router)
- [Supabase](https://supabase.com) — authentication and database (runs locally via Docker)
- [Google Gemini](https://ai.google.dev) — AI image analysis via Supabase Edge Functions
- TypeScript

---

## Local development setup

### Prerequisites

Install these once:

- [Node.js](https://nodejs.org) (v18+)
- [Docker Desktop](https://www.docker.com/products/docker-desktop)
- [Expo Go](https://expo.dev/go) on your phone
- Supabase CLI: `npm install -g supabase`

### Environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

`.env` variables:
```
EXPO_PUBLIC_SUPABASE_URL=http://<your-local-ip>:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key from supabase status>
EXPO_PUBLIC_SUPABASE_EDGE_FUNCTION_URL=http://<your-local-ip>:54321/functions/v1/analyze-ingredients
```

`supabase/functions/.env`:
```
GEMINI_API_KEY=<your Google AI Studio key>
```

> **Finding your local IP:** Run `ipconfig` (Windows) or `ifconfig` (Mac/Linux) and look for your Wi-Fi IPv4 address. Your phone must be on the same Wi-Fi network.

---

## Startup sequence (run every time)

> If you haven't touched the project in a while, follow all four steps in order.

**1. Start Docker Desktop** and wait for it to finish loading.

**2. Start local Supabase:**
```bash
npx supabase start
```
This spins up the local database and edge function runtime. Takes ~30 seconds on first run.

**3. Check your local IP hasn't changed:**
```bash
# Windows
ipconfig

# Mac / Linux
ipconfig getifaddr en0
```
If the IP in your `.env` doesn't match, update both `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_EDGE_FUNCTION_URL`.

**4. Start the Expo dev server:**
```bash
npx expo start
```
Scan the QR code in the terminal with Expo Go on your phone. Your phone must be on the same Wi-Fi as your computer.

---

## Stopping

```bash
# Stop Expo: Ctrl+C in the terminal

# Stop Supabase
npx supabase stop
```

---

## Docker DNS (one-time fix if edge functions can't reach the internet)

If you see `name resolution failed` errors when scanning, open Docker Desktop → Settings → Docker Engine and add `"dns"` to the top level:

```json
{
  "dns": ["8.8.8.8", "8.8.4.4"],
  "builder": { ... },
  "experimental": false
}
```

Apply & Restart Docker, then re-run `npx supabase start`.
