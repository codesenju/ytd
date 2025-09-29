'use client'

import { useState } from 'react'

export default function APIPage() {
  const [apiKey, setApiKey] = useState('')
  const [url, setUrl] = useState('')
  const [response, setResponse] = useState('')

  const testAPI = async () => {
    try {
      const res = await fetch('/api/v1/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, apiKey })
      })
      const data = await res.json()
      setResponse(JSON.stringify(data, null, 2))
    } catch (error) {
      setResponse(`Error: ${error}`)
    }
  }

  return (
    <div className="api-page">
      <div className="api-container">
        <h1>API Documentation</h1>
        
        <section className="api-section">
          <h2>Overview</h2>
          <p>YTD Pro provides a REST API for programmatic video downloading with rate limiting and authentication.</p>
        </section>

        <section className="api-section">
          <h2>Authentication</h2>
          <div className="code-block">
            <code>API Key required in request body</code>
          </div>
        </section>

        <section className="api-section">
          <h2>Endpoints</h2>
          
          <div className="endpoint">
            <h3>POST /api/v1/download</h3>
            <p>Download a YouTube video or audio</p>
            
            <h4>Request Body:</h4>
            <div className="code-block">
              <pre>{`{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "trim": 30,
  "audioOnly": false,
  "apiKey": "your-api-key"
}`}</pre>
            </div>

            <h4>Response:</h4>
            <div className="code-block">
              <pre>{`{
  "success": true,
  "filename": "video.mp4",
  "videoId": "VIDEO_ID",
  "downloadUrl": "/api/files/video.mp4"
}`}</pre>
            </div>
          </div>

          <div className="endpoint">
            <h3>GET /api/v1/docs</h3>
            <p>Get complete API documentation in JSON format</p>
          </div>
        </section>

        <section className="api-section">
          <h2>Rate Limits</h2>
          <ul>
            <li>5 requests per minute per IP address</li>
            <li>Rate limit headers included in responses</li>
            <li>429 status code when limit exceeded</li>
          </ul>
        </section>

        <section className="api-section">
          <h2>cURL Examples</h2>
          <div className="code-block">
            <pre>{`# Download video
curl -X POST /api/v1/download \\
  -H "Content-Type: application/json" \\
  -d '{
    "url": "https://www.youtube.com/watch?v=VIDEO_ID",
    "apiKey": "your-api-key"
  }'

# Download audio only
curl -X POST /api/v1/download \\
  -H "Content-Type: application/json" \\
  -d '{
    "url": "https://www.youtube.com/watch?v=VIDEO_ID",
    "audioOnly": true,
    "apiKey": "your-api-key"
  }'`}</pre>
          </div>
        </section>

        <section className="api-section">
          <h2>Test API</h2>
          <div className="test-form">
            <input
              type="text"
              placeholder="API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="test-input"
            />
            <input
              type="text"
              placeholder="YouTube URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="test-input"
            />
            <button onClick={testAPI} className="test-button">
              Test API
            </button>
            {response && (
              <div className="response-block">
                <pre>{response}</pre>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}