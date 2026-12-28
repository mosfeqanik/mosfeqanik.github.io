// Writes the rendered page into dist/index.html, so search engines and link readers
// that don't run JavaScript still get the full text. Run by `npm run build`.
import { readFile, writeFile } from 'node:fs/promises'

process.env.NODE_ENV = 'production'
const { render } = await import('../node_modules/.prerender/entry-server.js')

const file = new URL('../dist/index.html', import.meta.url)
const page = await readFile(file, 'utf8')
const slot = '<div id="root"></div>'
if (!page.includes(slot)) throw new Error(`dist/index.html has no ${slot}`)

const html = render()
await writeFile(file, page.replace(slot, () => `<div id="root">${html}</div>`))
console.log(`prerendered ${Math.round(html.length / 1024)} kB into dist/index.html`)
