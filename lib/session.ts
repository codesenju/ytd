import { cookies } from 'next/headers'
import { v4 as uuidv4 } from 'uuid'
import fs from 'fs/promises'
import path from 'path'

export interface DownloadRecord {
  id: string
  filename: string
  originalUrl: string
  videoId: string
  downloadedAt: string
  trimmed?: boolean
  trimDuration?: number
  sessionExpiry?: number
}

const SESSIONS_DIR = path.join(process.cwd(), 'sessions')

export async function getSessionId(): Promise<string> {
  const cookieStore = cookies()
  let sessionId = cookieStore.get('session-id')?.value

  if (!sessionId) {
    sessionId = uuidv4()
  }

  await fs.mkdir(SESSIONS_DIR, { recursive: true })
  
  // Clean expired sessions
  await cleanExpiredSessions()
  
  return sessionId
}

export async function cleanExpiredSessions() {
  try {
    const files = await fs.readdir(SESSIONS_DIR)
    const now = Date.now()
    const TWELVE_HOURS = 12 * 60 * 60 * 1000
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(SESSIONS_DIR, file)
        const stats = await fs.stat(filePath)
        
        if (now - stats.mtime.getTime() > TWELVE_HOURS) {
          // Delete session file and associated downloads
          const sessionData = JSON.parse(await fs.readFile(filePath, 'utf-8'))
          
          // Delete associated video files
          for (const record of sessionData) {
            try {
              const videoPath = path.join(process.cwd(), 'downloads', record.filename)
              await fs.unlink(videoPath)
            } catch {}
          }
          
          // Delete session file
          await fs.unlink(filePath)
        }
      }
    }
  } catch (error) {
    console.error('Failed to clean expired sessions:', error)
  }
}

export async function saveDownloadRecord(sessionId: string, record: DownloadRecord) {
  const sessionFile = path.join(SESSIONS_DIR, `${sessionId}.json`)
  
  let records: DownloadRecord[] = []
  try {
    const data = await fs.readFile(sessionFile, 'utf-8')
    records = JSON.parse(data)
  } catch {}

  records.push({...record, sessionExpiry: Date.now() + (12 * 60 * 60 * 1000)})
  await fs.writeFile(sessionFile, JSON.stringify(records, null, 2))
}

export async function getDownloadHistory(sessionId: string): Promise<DownloadRecord[]> {
  const sessionFile = path.join(SESSIONS_DIR, `${sessionId}.json`)
  
  try {
    const data = await fs.readFile(sessionFile, 'utf-8')
    return JSON.parse(data)
  } catch {
    return []
  }
}