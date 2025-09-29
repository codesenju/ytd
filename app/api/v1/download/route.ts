import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import { rateLimit } from '@/lib/rateLimit'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  // Rate limiting: 5 requests per minute
  const rateLimitResult = rateLimit(request, 5, 60000)
  
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { 
        error: 'Rate limit exceeded. Please try again later.',
        resetTime: rateLimitResult.resetTime 
      }, 
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': '5',
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rateLimitResult.resetTime?.toString() || '',
        }
      }
    )
  }

  try {
    const { url, trim, audioOnly, apiKey } = await request.json()

    // Simple API key validation
    if (!apiKey || apiKey !== process.env.API_KEY) {
      return NextResponse.json(
        { error: 'Invalid or missing API key' }, 
        { status: 401 }
      )
    }

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' }, 
        { status: 400 }
      )
    }

    // Extract video ID
    let videoId: string
    const urlMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([^&\n?#]+)/)
    
    if (urlMatch) {
      videoId = urlMatch[1]
    } else if (/^[a-zA-Z0-9_-]{11}$/.test(url)) {
      videoId = url
    } else {
      return NextResponse.json(
        { error: 'Invalid YouTube URL or video ID' }, 
        { status: 400 }
      )
    }

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`
    const outputDir = path.join(process.cwd(), 'downloads')

    await execAsync(`mkdir -p "${outputDir}"`)

    // Download with format selection
    const format = audioOnly ? 'bestaudio' : 'best[ext=mp4]'
    let downloadCmd = `cd "${outputDir}" && yt-dlp -f "${format}" --cookies-from-browser chrome "${videoUrl}" -o "%(title)s.%(ext)s"`
    
    if (audioOnly) {
      downloadCmd += ' --extract-audio --audio-format mp3 --audio-quality 0'
    }
    
    await execAsync(downloadCmd)

    // Get filename
    let filename: string
    if (audioOnly) {
      const titleCmd = `cd "${outputDir}" && yt-dlp --get-title --cookies-from-browser chrome "${videoUrl}"`
      const { stdout: title } = await execAsync(titleCmd)
      filename = `${title.trim()}.mp3`
    } else {
      const filenameCmd = `cd "${outputDir}" && yt-dlp --get-filename -f "${format}" --cookies-from-browser chrome "${videoUrl}" -o "%(title)s.%(ext)s"`
      const { stdout: rawFilename } = await execAsync(filenameCmd)
      filename = rawFilename.trim()
    }
    
    const cleanFilename = filename

    let finalFilename = cleanFilename

    if (trim && trim > 0) {
      const trimmedFilename = `trimmed_${cleanFilename}`
      const codec = audioOnly ? '-c:a copy' : '-c copy'
      const trimCmd = `cd "${outputDir}" && ffmpeg -y -i "${cleanFilename}" -t ${trim} ${codec} "${trimmedFilename}"`
      await execAsync(trimCmd)
      finalFilename = trimmedFilename
    }

    const response = NextResponse.json({ 
      success: true, 
      filename: finalFilename,
      videoId,
      downloadUrl: `/api/files/${encodeURIComponent(finalFilename)}`
    })

    response.headers.set('X-RateLimit-Limit', '5')
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())

    return response

  } catch (error) {
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Download failed' 
    }, { status: 500 })
  }
}