import { NextRequest, NextResponse } from 'next/server'
import { readFile, stat } from 'fs/promises'
import path from 'path'

export async function GET(
  request: NextRequest,
  { params }: { params: { filename: string } }
) {
  try {
    const filename = decodeURIComponent(params.filename)
    const filePath = path.join(process.cwd(), 'downloads', filename)
    
    // Check if file exists
    await stat(filePath)
    
    const fileBuffer = await readFile(filePath)
    
    // Determine content type based on file extension
    const ext = path.extname(filename).toLowerCase()
    const contentType = ext === '.mp3' ? 'audio/mpeg' : 'video/mp4'
    
    // Clean filename for download
    const cleanFilename = filename.replace(/[^\w\s.-]/g, '_')
    
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${cleanFilename}"`,
        'Content-Length': fileBuffer.length.toString(),
      },
    })
  } catch (error) {
    console.error('File download error:', error)
    console.error('Requested filename:', params.filename)
    console.error('Decoded filename:', decodeURIComponent(params.filename))
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  }
}