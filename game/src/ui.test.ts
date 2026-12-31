import { expect, test, vi } from 'vitest'

vi.mock('./play', () => ({ input: {} }))
vi.mock('./online', () => ({ MIN_AGE: 13, PORTAL: true }))
vi.mock('./art', () => ({
  charUrl: (s: string) => s,
  danceSteps: () => [],
  heroLook: () => 'hero',
  lookFor: () => 'hero',
  picture: () => 'idle',
}))

function installDomMocks(reducedMotion: boolean) {
  const screen = { style: { backgroundImage: '' }, innerHTML: '', hidden: true, querySelector: () => null }
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)' && reducedMotion,
    media: query,
  }))
  vi.stubGlobal('document', {
    body: { classList: { contains: () => false } },
    querySelector: (selector: string) => (selector === '#screen' ? screen : null),
  })
  return screen
}

test('how() omits autoplay when prefers-reduced-motion is reduce and keeps poster and controls', async () => {
  const screen = installDomMocks(true)
  const { how } = await import('./ui')
  how('Done')
  expect(screen.innerHTML).toContain('<video ')
  expect(screen.innerHTML).toContain('poster="how-to-play.webp"')
  expect(screen.innerHTML).toContain(' controls')
  expect(screen.innerHTML).not.toContain(' autoplay')
})

test('how() includes autoplay when reduced motion is off', async () => {
  const screen = installDomMocks(false)
  const { how } = await import('./ui')
  how('Start')
  expect(screen.innerHTML).toContain('<video ')
  expect(screen.innerHTML).toContain(' autoplay')
})
