import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import { cookies } from 'next/headers'
import { getSessionId, saveDownloadRecord, DownloadRecord } from '@/lib/session'
import { v4 as uuidv4 } from 'uuid'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  try {
    const { url, trim, audioOnly } = await request.json()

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
    const outputDir = path.join(process.cwd(), 'downloads')

    // Create downloads directory
    await execAsync(`mkdir -p "${outputDir}"`)

    // Download with format selection
    const format = audioOnly ? 'bestaudio' : 'best[ext=mp4]'
    const outputTemplate = audioOnly ? '%(title)s.%(ext)s' : '%(title)s.%(ext)s'
    
    let downloadCmd = `cd "${outputDir}" && yt-dlp -f "${format}" --cookies-from-browser chrome "${videoUrl}" -o "${outputTemplate}"`
    
    if (audioOnly) {
      downloadCmd += ' --extract-audio --audio-format mp3 --audio-quality 0'
    }
    
    await execAsync(downloadCmd)

    // Get actual filename from filesystem
    const fs = require('fs')
    const files = fs.readdirSync(outputDir)
    let filename: string
    
    if (audioOnly) {
      filename = files.find((f: string) => f.endsWith('.mp3') && !f.startsWith('trimmed_')) || ''
    } else {
      filename = files.find((f: string) => f.endsWith('.mp4') && !f.startsWith('trimmed_')) || ''
    }
    
    if (!filename) {
      throw new Error('Downloaded file not found in directory')
    }
    
    const cleanFilename = filename

    let finalFilename = cleanFilename

    // Trim if requested
    if (trim && trim > 0) {
      const fileExtension = audioOnly ? '.mp3' : '.mp4'
      const baseFilename = cleanFilename.replace(/\.[^/.]+$/, '')
      const trimmedFilename = `trimmed_${baseFilename}${fileExtension}`
      const codec = audioOnly ? '-c:a copy' : '-c copy'
      const trimCmd = `cd "${outputDir}" && ffmpeg -y -i "${cleanFilename}" -t ${trim} ${codec} "${trimmedFilename}"`
      await execAsync(trimCmd)
      
      // Verify trimmed file exists
      const fs = require('fs')
      const trimmedPath = path.join(outputDir, trimmedFilename)
      if (fs.existsSync(trimmedPath)) {
        finalFilename = trimmedFilename
      } else {
        throw new Error('Trimmed file was not created successfully')
      }
    }

    // Get or create session
    const sessionId = await getSessionId()
    const cookieStore = cookies()
    
    // Save download record
    const record: DownloadRecord = {
      id: uuidv4(),
      filename: finalFilename,
      originalUrl: url,
      videoId,
      downloadedAt: new Date().toISOString(),
      trimmed: !!trim,
      trimDuration: trim
    }
    
    await saveDownloadRecord(sessionId, record)
    
    const response = NextResponse.json({ 
      success: true, 
      filename: finalFilename,
      videoId,
      sessionId
    })
    
    response.cookies.set('session-id', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30 // 30 days
    })
    
    return response

  } catch (error) {
    console.error('Download error:', error)
    
    // Try fallback without cookies if cookie method fails
    if (error instanceof Error && error.message.includes('cookies')) {
      try {
        const fallbackCmd = `cd "${outputDir}" && yt-dlp -f "best[ext=mp4]" "${videoUrl}" -o "%(title)s.%(ext)s"`
        await execAsync(fallbackCmd)
        
        const filenameCmd = `cd "${outputDir}" && yt-dlp --get-filename -f "best[ext=mp4]" "${videoUrl}" -o "%(title)s.%(ext)s"`
        const { stdout: filename } = await execAsync(filenameCmd)
        const cleanFilename = filename.trim()
        
        return NextResponse.json({ 
          success: true, 
          filename: cleanFilename,
          videoId,
          warning: 'Downloaded without age verification - some videos may be unavailable'
        })
      } catch (fallbackError) {
        // Continue to original error handling
      }
    }
    
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Download failed' 
    }, { status: 500 })
  }
}