export const profile = {
  login: 'BenNotix',
  labels: ['Lyon, France', 'CTO, Surmounted', 'COO, the element'],
  title: ['Builder at heart,', 'operator by trade.'],
  lines: [
    'I build the tools our teams run on.',
    'Also known as Ben l’éclair.',
    'Still on a quest to stop being a JSON developer.',
  ],
  stations: ['Apps', 'Websites', 'Automations', 'AI agents', 'Hosting'],
  houses: [
    { name: 'Picture Element', role: 'Creative agency' },
    { name: 'Pep’s', role: 'Film production' },
    { name: 'Share Bien', role: 'Influence agency' },
    { name: 'Surmounted', role: 'Tech studio', active: true },
  ],
  stack: ['TypeScript', 'React', 'Next.js', 'Payload', 'PostgreSQL', 'Supabase', 'three.js', 'n8n', 'MCP', 'Docker', 'Coolify', 'Cloudflare', 'GitHub Actions', 'Linux', 'Swift'],
  buttons: [
    { id: 'project', label: 'Start a project ↗', primary: true },
    { id: 'group', label: 'Meet the group ↗' },
  ],
  // Repositories named n8n-nodes-* are found on their own. This only sets a shorter text for the table.
  owners: ['BenNotix', 'surmounted'],
  nodes: {
    'n8n-nodes-bifrost': ['Bifrost', 'Call the Bifrost LLM gateway from a workflow'],
    'n8n-nodes-bipped': ['Bipped', 'Conversations, contacts, tickets and signed events from Bipped'],
    'n8n-nodes-claude-refine': ['Claude API', 'Prompt caching, structured outputs, citations and batches'],
    'n8n-nodes-frameio-v4': ['Frame.io V4', 'Projects, uploads, comments, shares and webhook triggers'],
    'n8n-nodes-furious': ['Furious Squad', 'CRM, proposals, projects, time tracking and invoicing'],
    'n8n-nodes-pitch': ['Pitch', 'Presentations from templates, sharing links and analytics'],
    'n8n-nodes-synology-filestation': ['Synology File Station', 'Manage NAS files and start workflows when they change'],
  },
}
