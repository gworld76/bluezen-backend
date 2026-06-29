# BLUEZEN Backend API

Video downloader backend for the BLUEZEN FlutterFlow app.
Deployed on Vercel · Powered by RapidAPI Auto-Download-All-In-One

---

## API Endpoints

### POST /api/download
Downloads media from any supported social media URL.

**Request:**
```json
{ "url": "https://www.tiktok.com/@user/video/123" }
```

**Success (200):**
```json
{
  "success": true,
  "data": { ...RapidAPI media data... }
}
```

**YouTube blocked (403):**
```json
{
  "success": false,
  "blocked": true,
  "error": "YouTube links are not supported..."
}
```

**Invalid URL (400):**
```json
{ "success": false, "error": "Invalid URL format." }
```

---

### GET /api/health
```json
{ "status": "ok", "service": "BLUEZEN Video Downloader API" }
```

---

## Deploy to Vercel

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "BLUEZEN backend v1"
git remote add origin https://github.com/YOUR_USERNAME/bluezen-backend.git
git push -u origin main
```

### 2. Import to Vercel
1. Go to https://vercel.com → New Project
2. Import your GitHub repo
3. Click Deploy (no build settings needed)

### 3. Add Environment Variable
Vercel Dashboard → Project → Settings → Environment Variables:

| Variable | Value |
|---|---|
| `RAPIDAPI_KEY` | `be26ba1990msha7e5b8ea6ff98cep100006jsnef7b951dfa5f` |

Then: Deployments tab → ⋯ → Redeploy

---

## FlutterFlow Integration

**API Call setup:**
- Method: `POST`
- URL: `https://YOUR_PROJECT.vercel.app/api/download`
- Headers: `Content-Type: application/json`
- Body: `{ "url": "[urlInput]" }`

**YouTube Block handling:**
After API Call action, add Conditional:
- Condition: `response.blocked == true`
- TRUE branch → Show Snackbar: "YouTube not supported"
- FALSE branch → Download file from `response.data.medias[0].url`
