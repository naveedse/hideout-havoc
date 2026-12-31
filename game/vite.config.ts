import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

/**
 * Lets browsers keep every file for good: the page asks for them under /v<hash>/, which leads back to the same folder,
 * and the hash changes with any file.
 */
const versioned = (): Plugin => ({
  name: 'versioned', apply: 'build',
  closeBundle() {
    const hash = createHash('sha256')
    for (const f of readdirSync('dist', { recursive: true, encoding: 'utf8' }).sort())
      if (!f.endsWith('.DS_Store') && statSync(`dist/${f}`).isFile()) hash.update(f).update(readFileSync(`dist/${f}`))
    const v = `v${hash.digest('hex').slice(0, 10)}`
    symlinkSync('.', `dist/${v}`)
    writeFileSync('dist/index.html', readFileSync('dist/index.html', 'utf8').replace('<head>', `<head>\n    <base href="${v}/" />`))
  },
})

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'portal' ? [] : [versioned()],
  // The balance numbers and pose data live in ../design, next to the walkthrough.
  server: { fs: { allow: ['..'] }, proxy: { '/api': 'http://127.0.0.1:8787' } },
  build: { chunkSizeWarningLimit: 2000 },
}))
