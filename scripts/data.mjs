import { profile } from './profile.mjs'

export async function load() {
  const token = process.env.GITHUB_TOKEN
  if (!token) throw new Error('GITHUB_TOKEN is missing')
  const query = `{ user(login: "${profile.login}") { contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }`
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'user-agent': 'profile-readme' },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
  const { data, errors } = await response.json()
  if (errors) throw new Error(JSON.stringify(errors))
  const calendar = data.user.contributionsCollection.contributionCalendar
  return {
    contributions: calendar.totalContributions,
    weeks: calendar.weeks.map((week) => week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount }))),
  }
}
