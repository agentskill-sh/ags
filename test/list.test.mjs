import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

test('list renders legacy GitHub entries alongside current installs', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'ags-list-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const lock = join(home, 'agentskill', '.skill-lock.json')
  mkdirSync(join(home, 'agentskill'))
  const skills = {
    legacy: { sourceType: 'github' },
    current: { agents: ['codex'] },
  }
  const original = JSON.stringify({ version: 3, skills })
  writeFileSync(lock, original)

  const cli = fileURLToPath(new URL('../dist/index.js', import.meta.url))
  const list = (...args) => execFileSync(process.execPath, [cli, 'list', ...args], {
    cwd: home,
    env: { HOME: home, USERPROFILE: home, XDG_STATE_HOME: home, NO_COLOR: '1' },
    encoding: 'utf8',
  })

  const output = list()
  assert.match(output, /legacy.*\(filesystem only\)/)
  assert.match(output, /current.*Codex/)
  const rows = JSON.parse(list('--json')).skills
  assert.equal('agents' in rows.find(row => row.slug === 'legacy'), false)
  assert.deepEqual(rows.find(row => row.slug === 'current').agents, ['codex'])
  assert.equal(readFileSync(lock, 'utf8'), original)
})
