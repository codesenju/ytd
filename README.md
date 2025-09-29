# YouTube Video Downloader

A modern Next.js web application for downloading and editing YouTube videos using yt-dlp and ffmpeg.

## Prerequisites

- Node.js 18+
- yt-dlp installed globally: `pip install yt-dlp`
- ffmpeg installed: `brew install ffmpeg` (macOS) or equivalent
- Chrome browser (for age-restricted video support)

## Age-Restricted Videos

The app uses Chrome cookies to access age-restricted content. Make sure:
1. You're signed into YouTube in Chrome
2. Chrome is installed and accessible
3. For other browsers, modify the cookie source in the API

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000)

## Features

- Download YouTube videos in MP4 format
- Optional video trimming with ffmpeg
- Clean web interface
- API endpoint for programmatic access

## API Usage

POST `/api/download`
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "trim": 30
}
```