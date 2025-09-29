'use client'

import { useTheme } from './ThemeProvider'
import Image from 'next/image'
import { useState, useEffect, useRef } from 'react'

export function Header() {
  const { theme, setTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const [previewTheme, setPreviewTheme] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const themes = [
    { id: 'blue', name: 'Blue', icon: '🔵' },
    { id: 'skylar', name: 'Skylar', icon: '🌙' },
    { id: 'day', name: 'Day', icon: '☀️' },
    { id: 'night', name: 'Night', icon: '🌑' }
  ]

  const currentTheme = themes.find(t => t.id === theme) || themes[0]

  const handlePreview = (themeId: string) => {
    setPreviewTheme(themeId)
    document.documentElement.classList.remove('blue', 'skylar', 'day', 'night')
    if (themeId === 'blue') {
      document.documentElement.classList.add('blue')
    } else if (themeId === 'skylar') {
      document.documentElement.classList.add('skylar')
    } else if (themeId === 'day') {
      document.documentElement.classList.add('day')
    } else if (themeId === 'night') {
      document.documentElement.classList.add('night')
    }
  }

  const handleSelect = (themeId: string) => {
    setTheme(themeId as any)
    setIsOpen(false)
    setPreviewTheme(null)
  }

  const handleMouseLeave = () => {
    if (previewTheme) {
      document.documentElement.classList.remove('blue', 'skylar', 'day', 'night')
      if (theme === 'blue') {
        document.documentElement.classList.add('blue')
      } else if (theme === 'skylar') {
        document.documentElement.classList.add('skylar')
      } else if (theme === 'day') {
        document.documentElement.classList.add('day')
      } else if (theme === 'night') {
        document.documentElement.classList.add('night')
      }
      setPreviewTheme(null)
    }
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        handleMouseLeave()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [theme, previewTheme])

  return (
    <header className="cyber-header">
      <div className="header-content">
        <a href="/" className="brand">
          <Image 
            src={theme === 'skylar' || theme === 'night' ? '/escape925-logo.png' : '/escape925-blk-small.png'}
            alt="YTD Pro Logo" 
            width={32}
            height={32}
            className="brand-logo"
          />
          <span className="brand-text">YTD PRO</span>
        </a>
        
        <nav className="header-nav">
          <a href="/api" className="nav-link">API</a>
        </nav>
        
        <div className="theme-selector" onMouseLeave={handleMouseLeave} ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="theme-toggle"
          >
            <span className="toggle-glow"></span>
            <span className="toggle-icon">{currentTheme.icon}</span>
            <span className="dropdown-arrow">▼</span>
          </button>
          
          {isOpen && (
            <div className="theme-dropdown">
              {themes.map((t) => (
                <button
                  key={t.id}
                  className={`theme-option ${t.id === theme ? 'active' : ''}`}
                  onClick={() => handleSelect(t.id)}
                  onMouseEnter={() => handlePreview(t.id)}
                >
                  <span className="option-icon">{t.icon}</span>
                  <span className="option-name">{t.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}