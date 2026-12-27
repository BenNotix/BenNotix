import { readFileSync, writeFileSync } from 'node:fs'
import { load } from './data.mjs'
import { activity, button, group, hero, nodes, stack } from './panels.mjs'
import { profile } from './profile.mjs'

const root = new URL('../', import.meta.url)
const data = await load()
if (!data.nodes.length || data.weeks.length < 52) throw new Error('Incomplete data, the current profile is kept')

for (const theme of ['light', 'dark']) {
  for (const [name, draw] of Object.entries({ hero, group, nodes, activity, stack })) {
    writeFileSync(new URL(`assets/${name}-${theme}.svg`, root), draw(theme, false, data))
    writeFileSync(new URL(`assets/${name}-${theme}-small.svg`, root), draw(theme, true, data))
  }
  for (const item of profile.buttons) writeFileSync(new URL(`assets/button-${item.id}-${theme}.svg`, root), button(theme, item))
}

const cell = (text) => text.replace(/[\u2013\u2014]/g, '-').replace(/[|<>[\]`*_\\]/g, '\\$&').replace(/\s+/g, ' ').trim()
const blocks = {
  nodes: ['| Node | What it does | Version |', '| --- | --- | --- |', ...data.nodes.map((node) => `| [${cell(node.label)}](${node.url}) | ${cell(node.text)} | [${node.version}](${node.npm}) |`)],
  pulls: data.pulls.map((pull) => `- [${cell(pull.title)}](${pull.url}) in ${pull.repo}${pull.merged ? ', merged' : ', open'}`),
  releases: data.releases.map((release) => `- [${release.repo} ${release.tag}](${release.url}), ${release.date}`),
}

const file = new URL('README.md', root)
let readme = readFileSync(file, 'utf8')
for (const [name, lines] of Object.entries(blocks)) {
  const block = new RegExp(`(<!-- ${name}:start -->\\n)[\\s\\S]*?(<!-- ${name}:end -->)`)
  if (!block.test(readme)) throw new Error(`README.md has no ${name} block`)
  readme = readme.replace(block, (_, start, end) => `${start}${lines.join('\n')}\n${end}`)
}
writeFileSync(file, readme)
