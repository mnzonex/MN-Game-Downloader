# MN Game Downloader — Official Website

This folder contains the static source for the official website.

## Deployment
The existing Vercel project should remain connected to its existing domain:
https://mngamedownloader.vercel.app

Set the existing Vercel project's **Root Directory** to `website`. The website is static HTML, CSS, JavaScript, and image assets; no framework or build command is required.

## Automatic release details
The site reads the latest published stable release from:
`https://api.github.com/repos/mnzonex/MN-Game-Downloader/releases/latest`

Version labels and installer size are populated from that response. Download buttons use:
`https://github.com/mnzonex/MN-Game-Downloader/releases/latest/download/MN-Game-Downloader-Setup.exe`

Keep release versions out of website HTML; publish app updates using the existing GitHub Actions release workflow.

## About page
The developer and project introduction page is available at `/about.html`.

## SEO
Original page filenames and public URL paths are retained. Canonical metadata, `robots.txt`, and `sitemap.xml` are included.
