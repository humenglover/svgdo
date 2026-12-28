import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const paths = JSON.parse(await readFile(new URL('../src/data/hummingbird.json', import.meta.url), 'utf8'))
const target = (name) => new URL('../public/' + name, import.meta.url)
const markup = paths.map(([id, fill, d]) => `  <path id="${id}" fill="${fill}" d="${d}"/>`).join('\n')
const svg = (box, background = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">
${background}${markup}
</svg>
`

// Brand logo (transparent)
const logo = svg('0 0 960 760')
// Rounded square favicon (matches yuemu-picture-lite visual weight)
const favicon = svg(
  '58 -66 880 880',
  '  <rect x="58" y="-66" width="880" height="880" rx="175" fill="#fafbf6"/>\n',
)
// Full-bleed square icon for Apple touch icon & standard PWA icons
const square = svg('-22 -146 1040 1040', '  <rect x="-22" y="-146" width="1040" height="1040" fill="#fafbf6"/>\n')
// Android Adaptive Maskable icon: keeps the hummingbird comfortably inside the central 66% safe zone
// so circular / squircle / teardrop launcher masks never clip the wings or beak.
const maskable = svg('-192 -316 1380 1380', '  <rect x="-192" y="-316" width="1380" height="1380" fill="#fafbf6"/>\n')

const png = (art, size) => sharp(Buffer.from(art)).resize(size, size).png().toBuffer()

await mkdir(target('icons/'), { recursive: true })
await mkdir(target('icons/svg/'), { recursive: true })

await writeFile(target('logo.svg'), logo)
await writeFile(target('favicon.svg'), favicon)
await writeFile(target('icons/svg/logo.svg'), logo)
await writeFile(target('icons/app-icon.svg'), square)
await writeFile(target('icons/maskable-icon.svg'), maskable)

// Standard favicons & touch icons (matching yuemu-picture-lite official-web)
for (const size of [16, 32, 48, 96]) {
  await writeFile(target(`favicon-${size}x${size}.png`), await png(favicon, size))
}
await writeFile(target('apple-touch-icon.png'), await png(square, 180))

// Legacy root icon paths kept for backward compatibility
for (const size of [48, 192, 512]) {
  await writeFile(target(`icon-${size}.png`), await png(size === 48 ? favicon : square, size))
}

// Dedicated PWA icons (any + maskable)
for (const size of [192, 512, 1024]) {
  await writeFile(target(`icons/pwa-${size}x${size}.png`), await png(square, size))
}
for (const size of [192, 512]) {
  await writeFile(target(`icons/maskable-${size}x${size}.png`), await png(maskable, size))
}

// ICO directory entries refer to a separate PNG payload for each display scale.
const sizes = [16, 32, 48]
const frames = await Promise.all(sizes.map((size) => png(favicon, size)))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
frames.forEach((buffer, i) => {
  const pos = 6 + 16 * i
  header[pos] = header[pos + 1] = sizes[i]
  header.writeUInt16LE(1, pos + 4)
  header.writeUInt16LE(32, pos + 6)
  header.writeUInt32LE(buffer.length, pos + 8)
  header.writeUInt32LE(offset, pos + 12)
  offset += buffer.length
})
await writeFile(target('favicon.ico'), Buffer.concat([header, ...frames]))
console.log('✓ Generated full SVGDO favicon, Apple touch, PWA, and maskable icon suite')
