import './globals.css'
import { ThemeProvider } from './components/ThemeProvider'
import { Header } from './components/Header'
import { StructuredData } from './components/StructuredData'

export const metadata = {
  title: 'YouTube Video Downloader Pro - Free Online Video Download & MP3 Converter',
  description: 'Download YouTube videos in HD quality for free. Convert YouTube to MP4, MP3. Professional video downloader with trimming, editing tools. No software installation required.',
  keywords: 'YouTube downloader, free video downloader, YouTube to MP4, YouTube to MP3, online video converter, HD video download, YouTube shorts downloader, video trimmer, audio extractor',
  author: 'YTD Pro',
  viewport: 'width=device-width, initial-scale=1',
  robots: 'index, follow',
  canonical: 'https://ytdpro.com',
  alternates: {
    canonical: 'https://ytdpro.com'
  },
  openGraph: {
    title: 'YouTube Video Downloader Pro - Free HD Video Downloads',
    description: 'Download YouTube videos in HD quality for free. Convert to MP4, MP3 with professional editing tools.',
    type: 'website',
    locale: 'en_US',
    url: 'https://ytdpro.com',
    siteName: 'YTD Pro',
    images: [{
      url: '/og-image.jpg',
      width: 1200,
      height: 630,
      alt: 'YouTube Video Downloader Pro'
    }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YouTube Video Downloader Pro - Free HD Downloads',
    description: 'Download YouTube videos in HD quality for free. Convert to MP4, MP3.',
    images: ['/twitter-image.jpg']
  },
  verification: {
    google: 'your-google-verification-code',
    other: {
      'facebook-domain-verification': 'your-facebook-verification-code'
    }
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <Header />
          {children}
        </ThemeProvider>
        <StructuredData />
      </body>
    </html>
  )
}