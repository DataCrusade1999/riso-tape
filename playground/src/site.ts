/** What the cassette's label says. The flat one has room for the name only. */
export const LABEL = { name: 'riso-tape', line: 'Side A: two inks, one tape' }

const LINKS = [
  { label: '3D showcase', href: './index.html' },
  { label: 'Gazette in 3D', href: './gazette.html' },
  { label: 'Docs', href: '/docs/' },
]

/** The way round these two pages and back to the site they are published on. */
export const siteLinks = (current?: string) => LINKS.map((link) => ({ ...link, current: link.label === current }))
