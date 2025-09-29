import { NextRequest } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs'
import { getSessionId, saveDownloadRecord, DownloadRecord } from '@/lib/session'
import { v4 as uuidv4 } from 'uuid'

const execAsync = promisify(exec)

export async function POST(request: NextRequest) {
  const { url, trim, audioOnly } = await request.json()

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      const sendProgress = (progress: number, stage: string) => {
        const data = `data: ${JSON.stringify({ progress, stage })}\n\n`
        controller.enqueue(encoder.encode(data))
      }

      const processDownload = async () => {
        try {
          sendProgress(10, 'Connecting to YouTube...')
          
          // Extract video ID
          let videoId: string
          const urlMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([^&\n?#]+)/)
          
          if (urlMatch) {
            videoId = urlMatch[1]
          } else if (/^[a-zA-Z0-9_-]{11}$/.test(url)) {
            videoId = url
          } else {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'Invalid YouTube URL' })}\n\n`))
            controller.close()
            return
          }

          const videoUrl = `https://www.youtube.com/watch?v=${videoId}`
          const outputDir = path.join(process.cwd(), 'downloads')
          
          sendProgress(20, 'Preparing download...')
          await execAsync(`mkdir -p "${outputDir}"`)

          sendProgress(40, 'Downloading video...')
          
          const format = audioOnly ? 'bestaudio' : 'best[ext=mp4]'
          let downloadCmd = `cd "${outputDir}" && yt-dlp -f "${format}" --cookies-from-browser chrome "${videoUrl}" -o "%(title)s.%(ext)s"`
          
          if (audioOnly) {
            downloadCmd += ' --extract-audio --audio-format mp3 --audio-quality 0'
          }
          
          await execAsync(downloadCmd)
          sendProgress(80, 'Processing...')

          // Get actual filename from filesystem
          const files = fs.readdirSync(outputDir)
          let filename: string
          
          if (audioOnly) {
            filename = files.find(f => f.endsWith('.mp3') && !f.startsWith('trimmed_')) || ''
          } else {
            filename = files.find(f => f.endsWith('.mp4') && !f.startsWith('trimmed_')) || ''
          }
          
          if (!filename) {
            throw new Error('Downloaded file not found in directory')
          }

          let finalFilename = filename

          if (trim && trim > 0) {
            sendProgress(90, 'Trimming video...')
            const fileExtension = audioOnly ? '.mp3' : '.mp4'
            const baseFilename = filename.replace(/\.[^/.]+$/, '')
            const trimmedFilename = `trimmed_${baseFilename}${fileExtension}`
            const codec = audioOnly ? '-c:a copy' : '-c copy'
            const trimCmd = `cd "${outputDir}" && ffmpeg -y -i "${filename}" -t ${trim} ${codec} "${trimmedFilename}"`
            await execAsync(trimCmd)
            
            // Verify trimmed file exists
            const trimmedPath = path.join(outputDir, trimmedFilename)
            if (fs.existsSync(trimmedPath)) {
              finalFilename = trimmedFilename
            } else {
              throw new Error('Trimmed file was not created successfully')
            }
          }

          // Save download record
          const sessionId = await getSessionId()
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
          
          sendProgress(100, 'Complete!')
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ 
            complete: true, 
            filename: finalFilename,
            videoId,
            sessionId 
          })}\n\n`))
          
        } catch (error) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ 
            error: error instanceof Error ? error.message : 'Download failed' 
          })}\n\n`))
        } finally {
          controller.close()
        }
      }

      processDownload()
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}