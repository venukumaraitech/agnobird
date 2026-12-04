// Renders the app icon (build/icon.png, 1024px) from the same artwork as the in-app logo.
const { chromium } = require('playwright')
const path = require('path')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 24 24">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ff7a52"/><stop offset="1" stop-color="#ff4017"/></linearGradient></defs>
  <rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5.2" fill="url(#g)"/>
  <path d="M9.5 19V9.75a3.25 3.25 0 0 1 6.5 0V11.5" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="16" cy="15.6" r="1.35" fill="white"/></svg>`
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
  await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`)
  await page
    .locator('svg')
    .screenshot({ path: path.join(__dirname, 'icon.png'), omitBackground: true })
  await browser.close()
})()
