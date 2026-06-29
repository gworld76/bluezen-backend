// api/health.js — Health check endpoint
export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.status(200).json({
    status: "ok",
    service: "BLUEZEN Video Downloader API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
}
