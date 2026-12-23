/** What the cassette's label says. The flat one has room for the name only. */
export const LABEL = { name: 'riso-tape', line: 'Side A: two inks, one tape' }

const LINKS = [
  { label: '3D showcase', path: '' },
  { label: 'Gazette in 3D', path: 'gazette/' },
]

/** The way round these two pages and back to the site they are published on. `home` leads from the page to the first one. */
export const siteLinks = (home: './' | '../', current?: string) => [
  ...LINKS.map(({ label, path }) => ({ label, href: home + path, current: label === current })),
  { label: 'Docs', href: '/docs/' },
]
