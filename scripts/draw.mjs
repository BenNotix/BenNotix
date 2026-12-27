import { readFileSync } from 'node:fs'

const { display, pixel, cells } = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url)))
const CELL = 0.038
export { cells }

export const THEMES = {
  light: { bg: '#f2f4f9', card: '#ffffff', ink: '#000000', soft: '#555555', faint: '#cccccc', line: '#c9d6da', dot: '#379392', dotOpacity: 0.46, rail: '#379392', blue: '#0600ff', onBlue: '#ffffff', accent: '#0600ff', block: '#000000', caret: '#fff388', off: '#d5dbe4' },
  dark: { bg: '#000000', card: '#1a1a1a', ink: '#ffffff', soft: '#b3b3b3', faint: '#4d4d4d', line: '#333333', dot: '#ffffff', dotOpacity: 0.3, rail: '#5fa9a8', blue: '#0600ff', onBlue: '#ffffff', accent: '#ebea7c', block: '#ffffff', caret: '#0600ff', off: '#333333' },
}

export const n = (value) => +value.toFixed(2)

/** One drawing. Letters are defined once and reused, so an image needs no font. */
export function sheet({ width, height, theme, label, radius = 20, grid = 40, bare = false }) {
  const colors = THEMES[theme]
  const used = new Map()
  const styles = []
  const body = []

  const glyph = (font, char) => {
    const id = `${font[0]}${char.codePointAt(0)}`
    if (!used.has(id)) used.set(id, font === 'display' ? display.glyphs[char]?.[1] : pixel[char]?.[1])
    if (used.get(id) === undefined) throw new Error(`No ${font} glyph for ${char}`)
    return id
  }
  const layout = (font, text) => {
    let x = 0
    const chars = [...text].map((char, i, all) => {
      const at = x
      x += font === 'display' ? (display.glyphs[char]?.[0] ?? 0) + (display.kern[char + all[i + 1]] ?? 0) - 25 : (pixel[char]?.[0] ?? 0)
      return [char, at]
    })
    return { chars, width: x }
  }
  const unit = (font, size) => (font === 'display' ? size / 1000 : size * CELL)

  const api = {
    colors,
    add: (...parts) => void body.push(...parts),
    css: (rule) => void styles.push(rule),
    measure: (font, text, size) => layout(font, text).width * unit(font, size),
    /** `each` receives the index of a letter and returns its attributes. */
    text(font, text, x, y, size, { fill = colors.ink, anchor = 'start', each, attrs = '' } = {}) {
      const { chars, width: w } = layout(font, text)
      const scale = unit(font, size)
      const left = x - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0) * scale
      const uses = chars.filter(([char]) => char !== ' ').map(([char, at], i) => `<use href="#${glyph(font, char)}" x="${at}"${each ? ` ${each(i)}` : ''}/>`)
      body.push(`<g transform="translate(${n(left)} ${n(y)}) scale(${+scale.toFixed(5)})" fill="${fill}"${attrs && ` ${attrs}`}>${uses.join('')}</g>`)
      return w * scale
    },
    wrap(font, text, size, max) {
      const lines = ['']
      for (const word of text.split(' ')) {
        const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word
        if (api.measure(font, next, size) > max && lines.at(-1)) lines.push(word)
        else lines[lines.length - 1] = next
      }
      return lines
    },
    dots: (points, size, fill, attrs = '') => `<path d="${points.map(([x, y]) => `M${n(x)} ${n(y)}h0`).join('')}" stroke="${fill}" stroke-width="${n(size)}" stroke-linecap="round" fill="none"${attrs && ` ${attrs}`}/>`,
    ball: (r) => `<circle r="${r}" fill="url(#ball)"${theme === 'light' ? ' stroke="#000" stroke-opacity=".55" stroke-width="1"' : ''}/>`,
    corners(x, y, w, h, size = 9) {
      const s = size
      return `<path d="M${x} ${y + s}v${-s}h${s}M${x + w - s} ${y}h${s}v${s}M${x + w} ${y + h - s}v${s}h${-s}M${x + s} ${y + h}h${-s}v${-s}" fill="none" stroke="${colors.rail}" stroke-width="1.5"/>`
    },
    render() {
      const defs = [...used].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('')
      const surface = bare
        ? ''
        : `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${colors.bg}" stroke="${colors.line}"/><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius}" fill="url(#grid)"/>`
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">
<style>${styles.join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs><pattern id="grid" width="${grid}" height="${grid}" patternUnits="userSpaceOnUse"><circle cx="${grid / 2}" cy="${grid / 2}" r="1" fill="${colors.dot}" fill-opacity="${colors.dotOpacity}"/></pattern><radialGradient id="ball" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fbfbe5"/><stop offset=".45" stop-color="#fff388"/><stop offset="1" stop-color="#ebea7c"/></radialGradient>${defs}</defs>
${surface}
${body.join('\n')}
</svg>
`
    },
  }
  return api
}
