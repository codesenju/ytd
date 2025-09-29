import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 })
    }

    // Extract video ID
    let videoId: string
    const urlMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([^&\n?#]+)/)
    
    if (urlMatch) {
      videoId = urlMatch[1]
    } else if (/^[a-zA-Z0-9_-]{11}$/.test(url)) {
      videoId = url
    } else {
      return NextResponse.json({ error: 'Invalid YouTube URL or video ID' }, { status: 400 })
    }

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`

    // Get video duration using yt-dlp
    const durationCmd = `yt-dlp --get-duration --cookies-from-browser chrome "${videoUrl}"`
    const { stdout: durationStr } = await execAsync(durationCmd)
    
    // Parse duration (format: HH:MM:SS or MM:SS)
    const duration = durationStr.trim()
    const parts = duration.split(':').map(Number)
    
    let totalSeconds = 0
    if (parts.length === 3) {
      // HH:MM:SS
      totalSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2]
    } else if (parts.length === 2) {
      // MM:SS
      totalSeconds = parts[0] * 60 + parts[1]
    } else {
      // SS
      totalSeconds = parts[0]
    }

    return NextResponse.json({ 
      duration: totalSeconds,
      formatted: duration
    })

  } catch (error) {
    console.error('Duration check error:', error)
    return NextResponse.json({ 
      error: 'Could not get video duration',
      duration: 0 
    }, { status: 500 })
  }
}