// api/download.js — Vercel Serverless Function
// BLUEZEN Video Downloader Backend
// RapidAPI: auto-download-all-in-one.p.rapidapi.com

const RAPIDAPI_HOST = "auto-download-all-in-one.p.rapidapi.com";
const RAPIDAPI_ENDPOINT = "https://auto-download-all-in-one.p.rapidapi.com/v1/social/autolink";

const BLOCKED_DOMAINS = [
  "youtube.com",
  "youtu.be",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "yt.be",
];

function isYouTubeLink(url) {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return BLOCKED_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith("." + domain)
    );
  } catch {
    return false;
  }
}

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  // CORS — allow FlutterFlow app to call this from any origin
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST" && req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  // Accept URL from POST body or GET query param
  const videoUrl =
    req.method === "POST" ? req.body?.url : req.query?.url;

  // --- Validation ---
  if (!videoUrl || typeof videoUrl !== "string" || videoUrl.trim() === "") {
    return res.status(400).json({
      success: false,
      error: "Missing required parameter: url",
    });
  }

  const trimmedUrl = videoUrl.trim();

  if (!isValidUrl(trimmedUrl)) {
    return res.status(400).json({
      success: false,
      error: "Invalid URL format. Please provide a valid social media link.",
    });
  }

  // --- YouTube Blocker ---
  if (isYouTubeLink(trimmedUrl)) {
    return res.status(403).json({
      success: false,
      blocked: true,
      error: "YouTube links are not supported. Please paste a link from TikTok, Instagram, Twitter, Facebook, or another platform.",
    });
  }

  // --- RapidAPI Key ---
  const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;

  if (!RAPIDAPI_KEY) {
    console.error("RAPIDAPI_KEY environment variable is not set");
    return res.status(500).json({
      success: false,
      error: "Server configuration error.",
    });
  }

  // --- Call RapidAPI: auto-download-all-in-one ---
  try {
    const apiResponse = await fetch(RAPIDAPI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-rapidapi-host": RAPIDAPI_HOST,
        "x-rapidapi-key": RAPIDAPI_KEY,
      },
      body: JSON.stringify({ url: trimmedUrl }),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error("RapidAPI error:", apiResponse.status, errorText);
      return res.status(502).json({
        success: false,
        error: "Could not fetch media. The link may be private, expired, or unsupported.",
      });
    }

    const data = await apiResponse.json();

    // Return the full RapidAPI response wrapped in success envelope
    return res.status(200).json({
      success: true,
      data: data,
    });

  } catch (err) {
    console.error("Fetch error:", err.message);
    return res.status(500).json({
      success: false,
      error: "An unexpected error occurred. Please try again.",
    });
  }
}
