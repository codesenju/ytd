'use client'

import { useState, useEffect } from 'react'

interface DownloadRecord {
  id: string
  filename: string
  originalUrl: string
  videoId: string
  downloadedAt: string
  trimmed?: boolean
  trimDuration?: number
}

export default function Home() {
  const [url, setUrl] = useState('')
  const [trimDuration, setTrimDuration] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [downloads, setDownloads] = useState<DownloadRecord[]>([])
  const [sessionNotice, setSessionNotice] = useState('')
  const [progress, setProgress] = useState(0)
  const [progressStage, setProgressStage] = useState('')
  const [videoDuration, setVideoDuration] = useState<number | null>(null)
  const [showDurationWarning, setShowDurationWarning] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [audioOnly, setAudioOnly] = useState(false)
  const [showCookieBanner, setShowCookieBanner] = useState(false)


  useEffect(() => {
    fetchHistory()
    const hasSession = document.cookie.includes('session-id')
    const termsAccepted = localStorage.getItem('terms-accepted')
    setAcceptedTerms(!!termsAccepted)
    
    // Check cookie consent
    const cookieConsent = localStorage.getItem('cookie-consent')
    if (!cookieConsent) {
      setShowCookieBanner(true)
    }
    
    // Only show session notice once briefly
    if (!hasSession) {
      setSessionNotice('New session started')
      setTimeout(() => setSessionNotice(''), 3000)
    }
  }, [])

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/history')
      const data = await response.json()
      setDownloads(data.downloads || [])
    } catch (error) {
      console.error('Failed to fetch history:', error)
    }
  }

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!acceptedTerms) {
      setShowTerms(true)
      return
    }
    
    setLoading(true)
    setProgress(0)
    setProgressStage('Initializing...')
    setStatus('Starting download process...')
    setShowDurationWarning(false)

    // Check video duration if trimming is requested
    if (trimDuration) {
      try {
        setProgressStage('Checking video duration...')
        const durationResponse = await fetch('/api/duration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url })
        })
        
        if (durationResponse.ok) {
          const durationData = await durationResponse.json()
          const duration = durationData.duration
          setVideoDuration(duration)
          
          if (duration > 600) { // 10 minutes
            setShowDurationWarning(true)
            setStatus('⚠️ Long video detected! This may take several minutes as we download the full video before trimming.')
          }
        }
      } catch (error) {
        console.log('Duration check failed, continuing with download')
      }
    }

    // Use Server-Sent Events for real-time progress
    try {
      const response = await fetch('/api/download-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          url, 
          trim: trimDuration ? parseInt(trimDuration) : undefined,
          audioOnly 
        }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              
              if (data.progress !== undefined) {
                setProgress(data.progress)
                setProgressStage(data.stage)
              }
              
              if (data.complete) {
                setStatus(`Download completed: ${data.filename}. You can now download the file from the list below.`)
                fetchHistory()
                setUrl('')
                setTrimDuration('')
                setTimeout(() => {
                  setProgress(0)
                  setProgressStage('')
                  setShowDurationWarning(false)
                  document.querySelector('.assets-container')?.scrollIntoView({ behavior: 'smooth' })
                }, 2000)
              }
              
              if (data.error) {
                setStatus(`Download failed: ${data.error}`)
                setProgressStage('Failed')
              }
            } catch (e) {
              // Ignore JSON parse errors
            }
          }
        }
      }
    } catch (error) {
      setStatus('Network error occurred')
      setProgressStage('Error')
    } finally {
      setLoading(false)
    }
  }

  const handleFileDownload = (filename: string) => {
    const link = document.createElement('a')
    link.href = `/api/files/${encodeURIComponent(filename)}`
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this video? This action cannot be undone.')) return
    
    try {
      const response = await fetch(`/api/delete/${id}`, { method: 'DELETE' })
      if (response.ok) {
        fetchHistory()
        setStatus('Video deleted successfully')
      }
    } catch (error) {
      setStatus('Failed to delete video')
    }
  }

  const acceptTerms = () => {
    localStorage.setItem('terms-accepted', 'true')
    setAcceptedTerms(true)
    setShowTerms(false)
  }

  return (
    <div className="app">
      <div className="particles"></div>
      <div className="hero">
        <div className="hero-content">
          <div className="hero-badge">PROFESSIONAL VIDEO SOLUTIONS</div>
          <h1 className="hero-title">
            <span className="title-line">YouTube Video</span>
            <span className="title-line accent">Downloader Pro</span>
          </h1>
          <p className="hero-subtitle">
            Professional-grade YouTube video downloading and editing solution for businesses and content creators.
            <br />Streamline your workflow with high-quality video processing and management tools.
          </p>
          <div className="hero-cta">
            <div className="hero-stats">
              <div className="stat-item">
                <span className="stat-number">{downloads.length}</span>
                <span className="stat-label">Videos Downloaded</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-number">4K</span>
                <span className="stat-label">Max Quality</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-number">∞</span>
                <span className="stat-label">Possibilities</span>
              </div>
            </div>
          </div>
        </div>
        <div className="hero-panel">
          <div className="download-panel">
            <h3>Download & Edit Videos</h3>
            <form onSubmit={handleDownload} className="hero-form">
              <input
                type="text"
                placeholder="YouTube URL, Shorts URL, or Video ID"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                className="hero-input"
              />
              
              <div className="hero-slider-group">
                <label className="slider-title">Video Trim (Optional)</label>
                <input
                  type="range"
                  min="0"
                  max="300"
                  value={trimDuration || 0}
                  onChange={(e) => setTrimDuration(e.target.value === '0' ? '' : e.target.value)}
                  className="hero-slider"
                />
                <span className="slider-label">{trimDuration ? `Trim to ${trimDuration} seconds` : 'Full video (default)'}</span>
              </div>
              
              <div className="audio-toggle">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={audioOnly}
                    onChange={(e) => setAudioOnly(e.target.checked)}
                    className="toggle-checkbox"
                  />
                  <span className="toggle-text">Audio Only (MP3)</span>
                </label>
              </div>
              
              <button 
                className={`hero-download-btn ${loading ? 'processing' : ''}`}
                type="submit" 
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Download Video'}
              </button>
            </form>

            {loading && (
              <div className="hero-progress">
                <div className="progress-info">
                  <span className="progress-stage">{progressStage}</span>
                  <span className="progress-text">{Math.min(Math.round(progress), 100)}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{width: `${Math.min(progress, 100)}%`}}></div>
                </div>
              </div>
            )}

            {status && (
              <div className="hero-status">{status}</div>
            )}
          </div>
        </div>
      </div>

      <div className="assets-container">

        {downloads.length > 0 && (
          <div className="assets-section">
            <div className="assets-header">
              <h3>Downloaded Videos</h3>
              <span className="assets-count">{downloads.length} Files</span>
            </div>
            <div className="assets-list">
              {downloads.map((download, index) => (
                <div key={download.id} className="asset-item" style={{animationDelay: `${index * 0.05}s`}}>
                  <div className="asset-info">
                    <div className="asset-name">{download.filename}</div>
                    <div className="asset-details">
                      <span>📅 {new Date(download.downloadedAt).toLocaleString()}</span>
                      {download.trimmed && <span>✂️ {download.trimDuration}s</span>}
                    </div>
                  </div>
                  <div className="asset-controls">
                    <button 
                      className="control-btn download"
                      onClick={() => handleFileDownload(download.filename)}
                      title="Download"
                    >
                      ⬇
                    </button>
                    <button 
                      className="control-btn delete"
                      onClick={() => handleDelete(download.id)}
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {sessionNotice && (
        <div className="notification">{sessionNotice}</div>
      )}

      {showCookieBanner && (
        <div className="cookie-footer">
          <div className="cookie-content">
            <div className="cookie-text">
              <span className="cookie-icon">🍪</span>
              <span>We use cookies to enhance your experience and save preferences.</span>
            </div>
            <div className="cookie-actions">
              <button 
                className="cookie-accept" 
                onClick={() => {
                  localStorage.setItem('cookie-consent', 'accepted')
                  setShowCookieBanner(false)
                }}
              >
                Accept
              </button>
              <button 
                className="cookie-decline" 
                onClick={() => setShowCookieBanner(false)}
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {showTerms && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Terms of Service</h3>
            <div className="terms-content">
              <p><strong>IMPORTANT LEGAL NOTICE:</strong></p>
              <ul>
                <li>This service is intended for personal and educational use only</li>
                <li>Users must comply with YouTube's Terms of Service and applicable copyright laws</li>
                <li>Respect intellectual property rights and content creators</li>
                <li>We are not liable for any misuse of downloaded content</li>
                <li>Use this service responsibly and in accordance with all applicable laws</li>
              </ul>
              <p>By using this service, you acknowledge these terms and accept full responsibility for your usage.</p>
            </div>
            <div className="modal-actions">
              <button className="button" onClick={acceptTerms}>I Accept</button>
              <button className="button-secondary" onClick={() => setShowTerms(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}