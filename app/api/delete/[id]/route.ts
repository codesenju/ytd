import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDownloadHistory, saveDownloadRecord } from '@/lib/session'
import { unlink } from 'fs/promises'
import path from 'path'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies()
    const sessionId = cookieStore.get('session-id')?.value

    if (!sessionId) {
      return NextResponse.json({ error: 'No session found' }, { status: 400 })
    }

    const downloads = await getDownloadHistory(sessionId)
    const downloadToDelete = downloads.find(d => d.id === params.id)
    
    if (!downloadToDelete) {
      return NextResponse.json({ error: 'Download not found' }, { status: 404 })
    }

    // Delete file
    const filePath = path.join(process.cwd(), 'downloads', downloadToDelete.filename)
    try {
      await unlink(filePath)
    } catch (error) {
      // File might already be deleted, continue
    }

    // Update session history
    const updatedDownloads = downloads.filter(d => d.id !== params.id)
    const sessionFile = path.join(process.cwd(), 'sessions', `${sessionId}.json`)
    const fs = require('fs/promises')
    await fs.writeFile(sessionFile, JSON.stringify(updatedDownloads, null, 2))

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  }
}