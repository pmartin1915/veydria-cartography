#!/usr/bin/env node
/**
 * sync-world-data.test.mjs: what counts as "up to date" when the map takes over the lore's files.
 * Run: node --test scripts/sync-world-data.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('sync-world-data.mjs', import.meta.url))
// The files that have to be there, and need no conversion. The optional ones are left out.
const pairs = [
  ['geography/continents/veydria-topology.yaml', 'data/veydria-topology.yaml'],
  ['geography/MAP-PROMPT.md', 'data/MAP-PROMPT.md'],
  ['geography/veydria-schematic.svg', 'data/veydria-schematic.svg'],
  ['tools/map-viewer/data/positions.yaml', 'data/positions.yaml'],
]
const older = new Date('2026-01-01T00:00:00Z')
const newer = new Date('2026-06-01T00:00:00Z')

function rig(t) {
  const root = mkdtempSync(join(tmpdir(), 'carto-sync-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const [lore, map] = [join(root, 'lore'), join(root, 'map')]
  const write = (path, text, time) => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
    utimesSync(path, time, time)
  }
  const run = (...args) => {
    const { status, stdout } = spawnSync(process.execPath, [script, ...args], {
      encoding: 'utf8', env: { ...process.env, WORLDBUILDER_PATH: lore, CARTOGRAPHY_PATH: map },
    })
    return { status, stdout }
  }
  return { run, inLore: (i, text, time) => write(join(lore, pairs[i][0]), text, time), inMap: (i, text, time) => write(join(map, pairs[i][1]), text, time),
    read: i => readFileSync(join(map, pairs[i][1]), 'utf8') }
}

test('the same content is up to date, whatever the times and line endings are', t => {
  const { run, inLore, inMap } = rig(t)
  pairs.forEach((_, i) => { inLore(i, `one\ntwo ${i}\n`, newer); inMap(i, `one\r\ntwo ${i}\r\n`, older) })
  const { status, stdout } = run('--check')
  assert.equal(status, 0, stdout)
  assert.match(stdout, /4\/\d+ up to date, 0 stale, 0 missing/)
})

test('other content is found and copied, also when the map has the newer file', t => {
  const { run, inLore, inMap, read } = rig(t)
  pairs.forEach((_, i) => { inLore(i, `one\ntwo ${i}\n`, older); inMap(i, `one\ntwo ${i}\n`, newer) })
  inLore(1, 'one\nthree\n', older)
  const before = run('--check')
  assert.equal(before.status, 1)
  assert.match(before.stdout, /MAP-PROMPT\.md — differs from worldbuilder/)
  assert.match(before.stdout, /3\/\d+ up to date, 1 stale, 0 missing/)
  assert.equal(run().status, 0)
  assert.equal(read(1), 'one\nthree\n')
  assert.equal(run('--check').status, 0)
})

test('a file that is missing on either side is no success', t => {
  const { run, inLore, inMap } = rig(t)
  pairs.forEach((_, i) => { inLore(i, 'one\n', older); if (i) inMap(i, 'one\n', older) })
  assert.match(run('--check').stdout, /veydria-topology\.yaml — missing/)
  assert.equal(run('--check').status, 1)
  assert.equal(run().status, 0)
  assert.equal(run('--check').status, 0)
})
