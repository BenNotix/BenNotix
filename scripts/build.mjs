import { writeFileSync } from 'node:fs'
import { load } from './data.mjs'
import { activity, group, hero, project } from './panels.mjs'
import { profile } from './profile.mjs'

const data = await load()
if (data.weeks.length < 52) throw new Error('Incomplete data, the current profile is kept')

const save = (name, svg) => writeFileSync(new URL(`../assets/${name}.svg`, import.meta.url), svg)
for (const theme of ['light', 'dark']) {
  for (const [name, draw] of Object.entries({ hero, group, activity })) {
    save(`${name}-${theme}`, draw(theme, false, data))
    save(`${name}-${theme}-small`, draw(theme, true, data))
  }
  for (const item of profile.projects) save(`project-${item.logo}-${theme}`, project(theme, item))
}
