import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  return new Response('WebSocket endpoint - use Server-Sent Events instead', { 
    status: 200,
    headers: { 'Content-Type': 'text/plain' }
  })
}