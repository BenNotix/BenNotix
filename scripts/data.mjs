import { profile } from './profile.mjs'

const token = process.env.GITHUB_TOKEN
if (!token) throw new Error('GITHUB_TOKEN is missing')

async function get(url, options = {}, tries = 4) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) }).catch((error) => error)
    if (response.ok) return response.json()
    if (response.status === 404) return null
    if (attempt === tries) throw new Error(`${url}: ${response.status ?? response.message}`)
    await new Promise((resolve) => setTimeout(resolve, attempt * 3000))
  }
}

const headers = { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'profile-readme' }

async function graphql(query) {
  const body = await get('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query }) })
  if (body.errors) throw new Error(JSON.stringify(body.errors))
  return body.data
}

const repositories = 'repositories(first: 100, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER) { nodes { name url description isArchived releases(first: 1, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { tagName publishedAt url isPrerelease } } object(expression: "HEAD:package.json") { ... on Blob { text } } } }'

export async function load() {
  const { user, search, ...owners } = await graphql(`{
    user(login: "${profile.login}") { contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } }
    ${profile.owners.map((login, i) => `owner${i}: repositoryOwner(login: "${login}") { ${repositories} }`).join('\n')}
    search(query: "author:${profile.login} is:pr is:public sort:created-desc", type: ISSUE, first: 60) { nodes { ... on PullRequest { title url state createdAt repository { nameWithOwner owner { login } } } } }
  }`)

  const repos = Object.values(owners).flatMap((owner) => owner.repositories.nodes).filter((repo) => !repo.isArchived)
  const nodes = await Promise.all(
    repos.filter((repo) => repo.name.startsWith('n8n-nodes-') && repo.object?.text).map(async (repo) => {
      const { name } = JSON.parse(repo.object.text)
      const [latest, downloads] = await Promise.all([
        get(`https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`),
        get(`https://api.npmjs.org/downloads/point/last-month/${name}`),
      ])
      const [label, text] = profile.nodes[repo.name] ?? [repo.name.replace('n8n-nodes-', ''), repo.description ?? '']
      return latest && { label, text, url: repo.url, npm: `https://www.npmjs.com/package/${name}`, version: latest.version, downloads: downloads?.downloads ?? 0 }
    }),
  )

  const calendar = user.contributionsCollection.contributionCalendar
  return {
    contributions: calendar.totalContributions,
    weeks: calendar.weeks.map((week) => week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount }))),
    nodes: nodes.filter(Boolean).sort((a, b) => b.downloads - a.downloads),
    releases: repos
      .flatMap((repo) => repo.releases.nodes.filter((r) => r.publishedAt && !r.isPrerelease).map((r) => ({ repo: repo.name, tag: r.tagName, url: r.url, date: r.publishedAt.slice(0, 10) })))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5),
    pulls: search.nodes
      .filter((pull) => pull.state !== 'CLOSED' && ![...profile.owners, 'Picture-Element'].includes(pull.repository.owner.login))
      .slice(0, 5)
      .map((pull) => ({ title: pull.title, url: pull.url, repo: pull.repository.nameWithOwner, merged: pull.state === 'MERGED' })),
  }
}
