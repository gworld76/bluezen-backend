// api/download.js — BLUEZEN Video Downloader Backend
// RapidAPI: auto-download-all-in-one.p.rapidapi.com

const RAPIDAPI_HOST = "auto-download-all-in-one.p.rapidapi.com";
const RAPIDAPI_ENDPOINT = "https://auto-download-all-in-one.p.rapidapi.com/v1/social/autolink";

const BLOCKED_DOMAINS = [
  "youtube.com", "youtu.be", "m.youtube.com",
  "music.youtube.com", "youtube-nocookie.com", "yt.be",
];

function isYouTubeLink(url) {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return BLOCKED_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith("." + domain)
    );
  } catch { return false; }
}

function isValidUrl(url) {
  try { new URL(url); return true; }
  catch { return false; }
}

function pickBestMedia(medias) {
  if (!medias || medias.length === 0) return null;

  const priority = ["hd_no_watermark", "no_watermark"];
  for (const quality of priority) {
    const found = medias.find(
      (m) => m.quality === quality && m.type === "video"
    );
    if (found) return found;
  }
  const anyVideo = medias.find((m) => m.type === "video");
  return anyVideo || medias[0];
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method !== "POST" && req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const videoUrl = req.method === "POST" ? req.body?.url : req.query?.url;

  if (!videoUrl || typeof videoUrl !== "string" || videoUrl.trim() === "") {
    return res.status(400).json({ success: false, error: "Missing required parameter: url" });
  }

  const trimmedUrl = videoUrl.trim();

  if (!isValidUrl(trimmedUrl)) {
    return res.status(400).json({ success: false, error: "Invalid URL format." });
  }

  if (isYouTubeLink(trimmedUrl)) {
    return res.status(403).json({
      success: false,
      blocked: true,
      error: "YouTube links are not supported. Please use TikTok, Instagram, Twitter, Facebook, or another platform.",
    });
  }

  const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ success: false, error: "Server configuration error." });
  }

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
      return res.status(502).json({
        success: false,
        error: "Could not fetch media. The link may be private, expired, or unsupported.",
      });
    }

    const data = await apiResponse.json();
    const medias = data?.data?.medias || [];
    const bestMedia = pickBestMedia(medias);

    if (!bestMedia || !bestMedia.url) {
      return res.status(404).json({
        success: false,
        error: "No downloadable media found for this link.",
      });
    }

    const fileResponse = await fetch(bestMedia.url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15",
        "Referer": "https://www.tiktok.com/",
      },
      redirect: "follow",
    });

    if (!fileResponse.ok) {
      return res.status(200).json({
        success: true,
        downloadUrl: bestMedia.url,
        quality: bestMedia.quality,
        extension: bestMedia.extension || "mp4",
        data: data.data,
      });
    }

    const extension = bestMedia.extension || "mp4";
    const contentType = extension === "mp3" ? "audio/mpeg" : "video/mp4";

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="bluezen_download.${extension}"`);

    const buffer = await fileResponse.arrayBuffer();
    return res.status(200).send(Buffer.from(buffer));

  } catch (err) {
    console.error("Error:", err.message);
    return res.status(500).json({ success: false, error: "An unexpected error occurred." });
  }
}
