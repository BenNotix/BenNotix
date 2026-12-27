import { cells, n, sheet } from './draw.mjs'
import { profile } from './profile.mjs'

const number = new Intl.NumberFormat('en-US')
const pct = (value) => `${n(value * 100)}%`

function word(text) {
  const points = []
  let x = 0
  for (const letter of text) {
    const left = Math.min(...cells[letter].map((c) => c[0]))
    const right = Math.max(...cells[letter].map((c) => c[0]))
    const top = Math.min(...cells[letter].map((c) => c[1]))
    for (const [cx, cy] of cells[letter]) points.push([x + cx - left, cy - top])
    x += right - left + 3
  }
  return { points, columns: x - 2, rows: Math.max(...points.map((p) => p[1])) + 1 }
}

function heading(s, text, x, y, size, max) {
  const lines = s.wrap('display', text, size, max)
  lines.forEach((line, i) => s.text('display', line, x, y + i * size * 1.06, size))
  return y + (lines.length - 1) * size * 1.06
}

function capsule(s, text, cx, cy, size, { fill, stroke, color, attrs = '', pad = 16, height = size * 2.1 }) {
  const width = s.measure('pixel', text, size) + pad * 2
  s.add(`<g${attrs && ` ${attrs}`}><rect x="${n(cx - width / 2)}" y="${n(cy - height / 2)}" width="${n(width)}" height="${n(height)}" rx="${n(height / 2)}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}/>`)
  s.text('pixel', text, cx, cy + size * 0.35, size, { fill: color, anchor: 'middle' })
  s.add('</g>')
  return width
}

export function hero(theme, small) {
  const width = small ? 400 : 880
  const pad = small ? 24 : 40
  const height = small ? 456 : 570
  const s = sheet({ width, height, theme, label: `Ben. ${profile.title.join(' ')} ${profile.labels.join('. ')}.` })
  const c = s.colors
  const inner = width - pad * 2

  if (small) {
    s.text('pixel', profile.labels[0], pad, 40, 14, { fill: c.soft })
    s.text('pixel', profile.labels[1], width - pad, 40, 14, { fill: c.soft, anchor: 'end' })
  } else {
    s.text('pixel', profile.labels[0], pad, 48, 15, { fill: c.soft })
    s.text('pixel', profile.labels[1], width / 2, 48, 15, { fill: c.soft, anchor: 'middle' })
    s.text('pixel', profile.labels[2], width - pad, 48, 15, { fill: c.soft, anchor: 'end' })
  }

  // The name in dots, then the caret of the studio as a cursor.
  const name = word('BEN')
  const block = { columns: 12, rows: 6.4 }
  const pitch = inner / (name.columns + 2 + block.columns)
  const top = small ? 66 : 82
  const at = ([x, y]) => [pad + (x + 0.5) * pitch, top + (y + 0.5) * pitch]
  s.add(s.dots(name.points.map(at), pitch * 0.8, c.ink))
  const waves = new Map()
  for (const point of name.points) {
    const wave = Math.floor((point[0] + point[1]) / 2)
    waves.set(wave, [...(waves.get(wave) ?? []), at(point)])
  }
  s.css('.w{opacity:0;animation:w 7s linear infinite}@keyframes w{0%,14%,100%{opacity:0}5%,8%{opacity:1}}')
  for (const [wave, points] of [...waves].sort((a, b) => a[0] - b[0])) s.add(s.dots(points, pitch * 0.86, theme === 'light' ? c.blue : '#ebea7c', `class="w" style="animation-delay:${n(wave * 0.055 + 0.4)}s"`))
  const bx = pad + (name.columns + 2) * pitch
  const bs = (block.columns * pitch) / 79.78
  s.css('.c{animation:c 7s steps(1) infinite}@keyframes c{0%,28%,36%,44%,100%{opacity:1}32%,40%{opacity:0}}')
  s.add(`<g transform="translate(${n(bx)} ${n(top)}) scale(${n(bs)})"><path d="M0 0h79.78v42.73H0z" fill="${c.block}"/><path class="c" d="M8.76 33.98v-8.36h8.87v-8.36h8.88V8.84h26.7v8.42h8.88v8.36h8.93v8.36H53.21v-8.36h-8.88v-8.36h-8.94v8.36h-8.88v8.36z" fill="${c.caret}"/></g>`)

  let y = top + name.rows * pitch
  if (small) {
    profile.title.forEach((line, i) => s.text('display', line, pad, y + 52 + i * 40, 38))
    y += 92
  } else {
    const title = profile.title.join(' ')
    const size = Math.min(48, (48 * inner) / s.measure('display', title, 48))
    s.text('display', title, pad, y + 62, size)
    y += 62
  }

  // Sentences appear letter by letter, one after the other.
  const size = small ? 15 : 18
  const slot = 6
  const cycle = slot * profile.lines.length
  s.css(`.t{opacity:0;animation:t ${cycle}s steps(1) infinite}@keyframes t{0%{opacity:1}${pct((slot - 0.5) / cycle)},100%{opacity:0}}@media (prefers-reduced-motion:reduce){.first{opacity:1}}`)
  profile.lines.forEach((line, row) => {
    let typed = 0
    s.wrap('pixel', line, size, inner).forEach((part, i) => {
      const offset = typed
      s.text('pixel', part, pad, y + (small ? 36 : 40) + i * size * 1.4, size, { fill: c.accent, each: (k) => `class="t${row ? '' : ' first'}" style="animation-delay:${n(row * slot + (offset + k) * 0.035)}s"` })
      typed += part.replace(/ /g, '').length
    })
  })

  // A ball rolls along the rail and lights each stop.
  const rail = height - (small ? 76 : 74)
  const stops = profile.stations
  const duration = 14
  const step = 0.9 / stops.length
  let xs
  if (small) xs = stops.map((_, i) => pad + 24 + (i * (inner - 48)) / (stops.length - 1))
  else {
    const widths = stops.map((stop) => s.measure('pixel', stop, 15) + 36)
    const gap = (inner - widths.reduce((a, b) => a + b, 0)) / (stops.length - 1)
    let x = pad
    xs = widths.map((w) => ((x += w + gap), x - gap - w / 2))
  }
  s.add(`<path d="M${pad} ${rail}H${width - pad}" stroke="${c.rail}" stroke-width="1.5"/>`)
  const frames = [`0%{transform:translateX(${pad}px);opacity:0}`, `2%{opacity:1}`]
  xs.forEach((x, i) => frames.push(`${pct(0.04 + i * step + 0.03)},${pct(0.04 + i * step + step * 0.55)}{transform:translateX(${n(x)}px);opacity:1}`))
  frames.push(`97%{transform:translateX(${width - pad}px);opacity:1}`, `99%,100%{transform:translateX(${width - pad}px);opacity:0}`)
  s.css(`.b{transform:translateX(${n(xs[0])}px);animation:b ${duration}s cubic-bezier(.5,0,.3,1) infinite}@keyframes b{${frames.join('')}}`)
  stops.forEach((stop, i) => {
    const on = 0.04 + i * step + 0.025
    const off = 0.04 + i * step + step * 0.62
    s.css(`.s${i}{opacity:${i ? 0 : 1};animation:s${i} ${duration}s linear infinite}@keyframes s${i}{0%,${pct(on - 0.008)}{opacity:0}${pct(on)},${pct(off)}{opacity:1}${pct(off + 0.012)},100%{opacity:0}}`)
    s.add(`<path d="M${n(xs[i])} ${rail}v${small ? 9 : 12}" stroke="${c.rail}" stroke-width="1.5"/>`)
    if (small) {
      s.add(`<circle cx="${n(xs[i])}" cy="${rail + 13}" r="4" fill="${c.off}"/><circle class="s${i}" cx="${n(xs[i])}" cy="${rail + 13}" r="5" fill="${c.accent}"/>`)
      capsule(s, stop, width / 2, rail + 44, 15, { fill: c.blue, color: c.onBlue, attrs: `class="s${i}"` })
    } else {
      capsule(s, stop, xs[i], rail + 28, 15, { fill: c.card, stroke: c.line, color: c.ink, pad: 18 })
      capsule(s, stop, xs[i], rail + 28, 15, { fill: c.blue, stroke: c.blue, color: c.onBlue, pad: 18, attrs: `class="s${i}"` })
    }
  })
  s.add(`<g class="b"><g transform="translate(0 ${rail - 9})">${s.ball(8)}</g></g>`)
  return s.render()
}

export function group(theme, small) {
  const width = small ? 400 : 880
  const pad = small ? 24 : 40
  const height = small ? 440 : 350
  const s = sheet({ width, height, theme, label: `the element, one group of four houses: ${profile.houses.map((h) => `${h.name}, ${h.role.toLowerCase()}`).join('; ')}.` })
  const c = s.colors
  s.css('.f{stroke-dasharray:.1 11;animation:f 1.1s linear infinite}@keyframes f{to{stroke-dashoffset:-11.1}}')
  const line = (d) => s.add(`<path d="${d}" fill="none" stroke="${c.line}" stroke-width="1.5"/><path class="f" d="${d}" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>`)

  heading(s, 'Four houses, one group.', pad, small ? 60 : 74, small ? 29 : 40, width - pad * 2)
  const gap = 16
  const columns = small ? 2 : 4
  const cw = (width - pad * 2 - gap * (columns - 1)) / columns
  const ch = small ? 124 : 128
  const y0 = small ? 148 : 182
  const box = (i) => [pad + (i % columns) * (cw + gap), y0 + Math.floor(i / columns) * (ch + (small ? 20 : gap))]

  if (small) {
    profile.houses.forEach((_, i) => {
      const [x, y] = box(i)
      line(`M200 106V${y - 10}H${x + cw / 2}V${y}`)
    })
    capsule(s, 'the element / COO', 200, 98, 15, { fill: c.ink, color: c.bg })
  } else {
    profile.houses.forEach((_, i) => {
      const [x] = box(i)
      line(`M${width / 2} 126V154H${x + cw / 2}V${y0}`)
    })
    capsule(s, 'the element / COO', width / 2, 124, 16, { fill: c.ink, color: c.bg })
  }
  profile.houses.forEach((house, i) => {
    const [x, y] = box(i)
    const color = house.active ? c.onBlue : c.ink
    s.add(`<rect x="${n(x)}" y="${y}" width="${n(cw)}" height="${ch}" rx="14" fill="${house.active ? c.blue : c.card}"${house.active ? '' : ` stroke="${c.line}"`}/>`)
    s.text('pixel', `0${i + 1}`, x + 16, y + 30, 14, { fill: house.active ? c.onBlue : c.soft })
    if (house.active) capsule(s, 'CTO', x + cw - 36, y + 25, 13, { fill: '#fff388', color: '#000000', pad: 10, height: 24 })
    s.text('display', house.name, x + 16, y + ch - 42, small ? 18.5 : 21, { fill: color })
    s.text('pixel', house.role, x + 16, y + ch - 18, small ? 14 : 15, { fill: house.active ? c.onBlue : c.soft })
  })
  return s.render()
}

export function nodes(theme, small, data) {
  const width = small ? 400 : 880
  const pad = small ? 24 : 40
  const total = data.nodes.reduce((sum, node) => sum + node.downloads, 0)
  const head = small ? 148 : 128
  const row = small ? 56 : 42
  const height = head + data.nodes.length * row + (small ? 12 : 20)
  const s = sheet({ width, height, theme, label: `${data.nodes.length} n8n community nodes, ${number.format(total)} npm downloads in the last 30 days. ${data.nodes.map((node) => `${node.label} ${number.format(node.downloads)}`).join(', ')}.` })
  const c = s.colors
  const end = heading(s, `${data.nodes.length} nodes for n8n.`, pad, small ? 58 : 74, small ? 34 : 40, width - pad * 2)
  if (small) s.wrap('pixel', `${number.format(total)} npm downloads in the last 30 days`, 15, width - pad * 2).forEach((line, i) => s.text('pixel', line, pad, end + 30 + i * 21, 15, { fill: c.soft }))
  else {
    s.text('pixel', `${number.format(total)} npm downloads`, width - pad, 54, 16, { fill: c.accent, anchor: 'end' })
    s.text('pixel', 'in the last 30 days', width - pad, 76, 15, { fill: c.soft, anchor: 'end' })
  }
  const max = Math.max(1, ...data.nodes.map((node) => node.downloads))
  s.add(`<rect x="${pad - 10}" y="${head - 12}" width="${width - pad * 2 + 20}" height="${data.nodes.length * row + 8}" fill="${c.bg}"/>`)
  const left = small ? pad : 262
  const count = small ? 32 : 40
  const pitch = 11
  s.css('.d{animation:d 9s ease-in-out infinite}@keyframes d{0%,16%,100%{opacity:1}7%{opacity:.25}}')
  data.nodes.forEach((node, i) => {
    const y = head + i * row
    const cy = small ? y + 27 : y + 9
    const lit = Math.max(1, Math.round((node.downloads / max) * count))
    s.text('pixel', node.label, pad, y + (small ? 12 : 15), 16)
    s.text('pixel', number.format(node.downloads), width - pad - (small ? 0 : 74), y + (small ? 12 : 15), 16, { anchor: 'end' })
    if (!small) s.text('pixel', node.version, width - pad, y + 15, 14, { fill: c.soft, anchor: 'end' })
    const spot = (k) => [left + 4 + k * pitch, cy]
    if (lit < count) s.add(s.dots(Array.from({ length: count - lit }, (_, k) => spot(k + lit)), 3, c.off))
    for (let k = 0; k < lit; k += 4) s.add(s.dots(Array.from({ length: Math.min(4, lit - k) }, (_, j) => spot(k + j)), 7.5, c.accent, `class="d" style="animation-delay:${n(k * 0.04 + i * 0.12)}s"`))
  })
  return s.render()
}

export function activity(theme, small, data) {
  const width = small ? 400 : 880
  const pad = small ? 24 : 40
  const weeks = small ? data.weeks.slice(-26) : data.weeks
  const pitch = (width - pad * 2) / weeks.length
  const top = small ? 150 : 132
  const height = Math.round(top + pitch * 7 + 50)
  const days = data.weeks.flat()
  const active = days.filter((day) => day.count).length
  const s = sheet({ width, height, theme, label: `${number.format(data.contributions)} contributions in the last 12 months, on ${active} days.` })
  const c = s.colors
  heading(s, `${number.format(data.contributions)} contributions.`, pad, small ? 58 : 74, small ? 34 : 40, width)
  if (small) {
    s.text('pixel', `12 months, ${active} active days`, pad, 88, 15, { fill: c.soft })
    s.text('pixel', 'Last 26 weeks', pad, 112, 15, { fill: c.soft })
  } else {
    s.text('pixel', `${active} active days`, width - pad, 54, 16, { fill: c.accent, anchor: 'end' })
    s.text('pixel', 'in the last 12 months', width - pad, 76, 15, { fill: c.soft, anchor: 'end' })
  }
  s.add(`<rect x="${pad - 10}" y="${top - 8}" width="${width - pad * 2 + 20}" height="${height - top - 8}" fill="${c.bg}"/>`)
  const sorted = days.map((day) => day.count).filter(Boolean).sort((a, b) => a - b)
  const steps = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(sorted.length * q)] ?? 0)
  const sizes = [0.36, 0.52, 0.7, 0.9]
  s.css('.g{animation:g 10s ease-in-out infinite}@keyframes g{0%,12%,100%{opacity:1}5%{opacity:.2}}')
  let month
  let labelled = -9
  weeks.forEach((week, i) => {
    const x = pad + (i + 0.5) * pitch
    const groups = [[], [], [], [], []]
    for (const day of week) {
      const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay()
      groups[day.count ? 1 + steps.filter((limit) => day.count > limit).length : 0].push([x, top + (weekday + 0.5) * pitch])
    }
    if (groups[0].length) s.add(s.dots(groups[0], 3, c.off))
    const lit = sizes.map((size, k) => (groups[k + 1].length ? s.dots(groups[k + 1], size * pitch, c.accent) : '')).join('')
    if (lit) s.add(`<g class="g" style="animation-delay:${n(i * 0.05)}s">${lit}</g>`)
    const name = new Date(`${week[0].date}T00:00:00Z`).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
    if (name !== month && i - labelled > 2 && i < weeks.length - 2) {
      if (month || i === 0) {
        s.text('pixel', name, x - pitch / 2 + 2, height - 22, 14, { fill: c.soft })
        labelled = i
      }
    }
    month = name
  })
  return s.render()
}

export function stack(theme, small) {
  const width = small ? 400 : 880
  const height = small ? 52 : 60
  const s = sheet({ width, height, theme, radius: height / 2, grid: 30, label: `Tools I work with: ${profile.stack.join(', ')}.` })
  const c = s.colors
  const size = small ? 16 : 18
  const gap = 46
  const total = profile.stack.reduce((sum, name) => sum + s.measure('pixel', name, size) + gap, 0)
  s.css(`.m{animation:m ${Math.round(total / 38)}s linear infinite}@keyframes m{to{transform:translateX(${-n(total)}px)}}`)
  s.add(`<clipPath id="clip"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${height / 2 - 1}"/></clipPath><g clip-path="url(#clip)"><g class="m">`)
  let x = 28
  while (x < total + width) {
    for (const name of profile.stack) {
      x += s.text('pixel', name, x, height / 2 + size * 0.35, size)
      s.add(`<path d="M${n(x + gap / 2 - 5)} ${height / 2}h10m-5 -5v10" stroke="${c.rail}" stroke-width="1.5"/>`)
      x += gap
    }
  }
  s.add('</g></g>')
  return s.render()
}

export function button(theme, { label, primary }) {
  const height = 52
  const size = 18
  const probe = sheet({ width: 1, height: 1, theme, label })
  const width = Math.ceil(probe.measure('pixel', label, size)) + 52
  const s = sheet({ width, height, theme, label: label.replace(' ↗', ''), bare: true })
  const c = s.colors
  s.add(`<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${height / 2 - 1}" fill="${primary ? c.blue : c.card}" stroke="${primary ? c.blue : c.ink}" stroke-width="1.5"/>`)
  s.text('pixel', label, width / 2, height / 2 + size * 0.35, size, { anchor: 'middle', fill: primary ? c.onBlue : c.ink })
  return s.render()
}
