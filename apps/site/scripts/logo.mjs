// Renders Shepherd's logo from the shared artwork (@shepherd/icons LogoMark, the same drawing as
// the Shep mascot) into the files that cannot import React: the site's favicon/logo SVG and the
// desktop app's 1024 px icon. Run: pnpm --filter @shepherd/site logo
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const here = dirname(fileURLToPath(import.meta.url))
const vite = await createServer({
  root: resolve(here, '..'),
  server: { middlewareMode: true },
  logLevel: 'error',
})
try {
  const { LogoMark } = await vite.ssrLoadModule('@shepherd/icons')
  const svg = (props) =>
    renderToStaticMarkup(h(LogoMark, props))
      .replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"')
      .replace(/ width="\d+" height="\d+"/, '')
      .replace(/^(<svg[^>]*>)/, '$1<title>Shepherd</title>')

  // The favicon is shown tiny, so it gets the mark's bold small cut; the rest get full detail.
  writeFileSync(resolve(here, '../public/assets/logo.svg'), svg({ tile: true, size: 32 }))
  writeFileSync(resolve(here, '../public/assets/mark.svg'), svg({ size: 256 }))

  // Playwright is a dev tool here, not a dependency: use the copy on the machine.
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
  await page.setContent(
    `<body style="margin:0;background:transparent"><div style="width:1024px;height:1024px;padding:40px;box-sizing:border-box">${svg({ tile: true, size: 1024 })}</div></body>`,
  )
  await page.locator('div').screenshot({
    path: resolve(here, '../../desktop/build/icon.png'),
    omitBackground: true,
  })
  await browser.close()
  console.log('logo.svg, mark.svg and desktop icon.png written')
} finally {
  await vite.close()
}
