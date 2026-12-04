// Renders the React page to HTML at build time, so the published page has its full content
// without JavaScript (search engines, link previews), then React hydrates it in the browser.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const { render } = await import(`${root}dist-ssr/entry-server.js`)
const file = `${root}dist/index.html`
const html = await readFile(file, 'utf8')
if (!html.includes('<!--app-->')) throw new Error('index.html has no <!--app--> placeholder')
await writeFile(file, html.replace('<!--app-->', render()))
await rm(`${root}dist-ssr`, { recursive: true, force: true })
console.log('prerendered dist/index.html')
