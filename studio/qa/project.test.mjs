import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../previews/silom-creator/', import.meta.url))
const assets = join(root, 'assets')
const resources = join(assets, 'resources')
const json = file => JSON.parse(readFileSync(file, 'utf8'))

test('Cocos starts on the tracked Silom scene with DragonBones enabled', () => {
  const build = json(join(root, 'web-mobile.json'))
  const scene = json(join(assets, 'Silom.scene.meta'))
  assert.equal(build.startScene, scene.uuid)
  assert.ok(build.scenes.some(s => s.uuid === scene.uuid && s.url === 'db://assets/Silom.scene'))
  assert.ok(build.includeModules.includes('dragon-bones'))
  for (const file of ['Sunlight.effect', 'Flight.effect', 'Lilita.ttf']) {
    assert.ok(readFileSync(join(resources, file)).length, file)
  }
})

test('every Cocos asset has its own metadata and UUID', () => {
  const ids = new Map()
  for (const name of readdirSync(assets, { recursive: true })) {
    if (basename(name).startsWith('.')) continue
    const path = join(assets, name)
    if (name.endsWith('.meta')) {
      assert.ok(existsSync(path.slice(0, -5)), 'Orphaned metadata for ' + name)
      continue
    }
    const { uuid } = json(path + '.meta')
    assert.ok(uuid, 'Missing UUID for ' + name)
    assert.ok(!ids.has(uuid), name + ' reuses the UUID of ' + ids.get(uuid))
    ids.set(uuid, name)
  }
})

test('generated rules and audio match their sources without rewriting the checkout', () => {
  execFileSync(process.execPath, [join(root, 'prepare.mjs'), '--check'])
  assert.equal(Object.keys(json(join(resources, 'Effects.json'))).length, 52)
  assert.deepEqual(Object.keys(json(join(resources, 'Themes.json'))).sort(), ['free', 'hold', 'main', 'pick', 'story0', 'story1', 'story2', 'story3'])
})

test('all five DragonBones rigs have matching names, atlases and authoring exports', () => {
  for (const key of ['cast/mali', 'cast/chang', 'cast/ton', 'silom/silom', 'festival/festival']) {
    const base = join(resources, key)
    const rig = json(base + '_ske.json').armature[0]
    const atlas = json(base + '_tex.json')
    assert.equal(rig.name.toLowerCase(), basename(key))
    assert.equal(rig.name, atlas.name)
    assert.equal(atlas.imagePath, basename(base) + '_tex.webp')
    assert.ok(rig.animation.length && atlas.SubTexture.length && readFileSync(base + '_tex.webp').length, key)
    if (key.startsWith('festival/')) continue
    const source = key.startsWith('cast/') ? '../silom/cast' : '../dragonbones-lab'
    for (const suffix of ['_ske.json', '_tex.json', '_tex.webp']) {
      const original = join(root, source, basename(key) + suffix)
      assert.ok(readFileSync(original).equals(readFileSync(base + suffix)), 'Re-export ' + key + suffix)
    }
  }
})
