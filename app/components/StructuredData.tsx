export function StructuredData() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "YouTube Video Downloader Pro",
    "description": "Free online YouTube video downloader with HD quality downloads, MP3 conversion, and video editing tools",
    "url": "https://ytdpro.com",
    "applicationCategory": "MultimediaApplication",
    "operatingSystem": "Web Browser",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "featureList": [
      "YouTube video download",
      "HD quality downloads", 
      "MP3 audio extraction",
      "Video trimming",
      "Shorts support",
      "API access"
    ]
  }

  return (
    <script 
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  )
}