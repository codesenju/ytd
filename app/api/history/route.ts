import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDownloadHistory } from '@/lib/session'

export async function GET() {
  try {
    const cookieStore = cookies()
    const sessionId = cookieStore.get('session-id')?.value

    if (!sessionId) {
      return NextResponse.json({ downloads: [] })
    }

    const downloads = await getDownloadHistory(sessionId)
    return NextResponse.json({ downloads })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 })
  }
}