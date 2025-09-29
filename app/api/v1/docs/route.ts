import { NextResponse } from 'next/server'

export async function GET() {
  const docs = {
    title: "YouTube Downloader Pro API",
    version: "1.0.0",
    description: "Professional YouTube video downloading API with rate limiting",
    baseUrl: "/api/v1",
    endpoints: {
      "/download": {
        method: "POST",
        description: "Download a YouTube video",
        rateLimit: "5 requests per minute",
        headers: {
          "Content-Type": "application/json"
        },
        body: {
          url: "YouTube URL or video ID (required)",
          trim: "Trim duration in seconds (optional)",
          apiKey: "Your API key (required)"
        },
        responses: {
          200: {
            success: true,
            filename: "downloaded_video.mp4",
            videoId: "video_id",
            downloadUrl: "/api/files/downloaded_video.mp4"
          },
          400: { error: "Invalid URL or missing parameters" },
          401: { error: "Invalid or missing API key" },
          429: { error: "Rate limit exceeded" },
          500: { error: "Download failed" }
        }
      }
    },
    authentication: {
      type: "API Key",
      description: "Include your API key in the request body",
      example: "Contact admin for API key"
    },
    examples: {
      curl: `curl -X POST /api/v1/download \\
  -H "Content-Type: application/json" \\
  -d '{
    "url": "https://www.youtube.com/watch?v=VIDEO_ID",
    "trim": 30,
    "apiKey": "your-api-key"
  }'`
    }
  }

  return NextResponse.json(docs)
}