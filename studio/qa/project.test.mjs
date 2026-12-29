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
  assert.equal(Object.keys(json(join(resources, 'Effects.json'))).length, 62)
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

test('the river spirit has a complete skin over its own picture', () => {
  const poses = json(join(resources, 'Poses.json'))
  assert.deepEqual(Object.keys(poses), ['spirit'])
  assert.ok(readFileSync(join(resources, 'art/spirit.webp')).length)
  for (const [name, rig] of Object.entries(poses)) {
    const [grid, quads, skin] = ['grid', 'quads', 'skin'].map(k => Buffer.from(rig[k], 'base64'))
    const points = grid.length / 2
    for (let i = 0; i < quads.length; i += 2) assert.ok(quads.readUInt16LE(i) < points, name)
    rig.bones.forEach(([, parent], i) => assert.ok(parent < i, name + ' lists a bone before its parent'))
    let at = 0, count = 0, floats = points * 4
    while (at < skin.length) {
      const n = skin[at++]
      let sum = 0
      for (let j = 0; j < n; j++, at += 2) {
        assert.ok(skin[at] < rig.bones.length, name)
        sum += skin[at + 1]
      }
      assert.equal(sum, 255, name)
      count++
      floats += 3 * n
    }
    assert.equal(count, points, name)
    // DragonBones addresses its float table with 16 bits.
    assert.ok(floats < 65536, name)
  }
})

test('all three actors have whole skeletons and keep their feet, hands and prop finite in every act', async () => {
  const { Actor } = await import('../previews/silom-creator/assets/Actor.ts')
  for (const [who, key] of ['mali', 'chang', 'ton'].entries()) {
    const base = join(resources, 'actors', key)
    const rig = json(base + '_ske.json').armature[0], atlas = json(base + '_tex.json')
    const painted = new Set(atlas.SubTexture.map(s => s.name)), bones = new Set()
    for (const b of rig.bone) {
      assert.ok(!b.parent || bones.has(b.parent), key + ' lists ' + b.name + ' before its parent')
      bones.add(b.name)
    }
    for (const s of rig.slot) assert.ok(bones.has(s.parent), key + ' slot ' + s.name)
    const slots = new Map(rig.skin[0].slot.map(s => [s.name, s.display.length]))
    for (const s of rig.skin[0].slot) for (const d of s.display) assert.ok(painted.has(d.path ?? d.name), key + ' ' + d.name)
    // One knee up, one foot planted. Each leg must bend for itself.
    const poser = new Actor(rig.bone, who, 1)
    poser.act('idle')
    for (let i = 0; i < 90; i++) poser.step(1 / 60)
    const planted = poser.spot('footN').y, raised = poser.spot('footF').y
    poser.act('star')
    for (let i = 0; i < 66; i++) poser.step(1 / 60)
    assert.ok(Math.abs(poser.spot('footN').y - planted) < 12, key + ' stands on its near foot')
    assert.ok(poser.spot('footF').y < raised - 30, key + ' lifts its far knee')
    for (const act of ['idle', 'run', 'vault', 'jump', 'dance', 'surf', 'soar', 'close', 'ride', 'offer', 'aim', 'float', 'parade', 'pour', 'wai', 'wave', 'spray', 'fire', 'hop', 'wow', 'star']) {
      const a = new Actor(rig.bone, who, 1)
      a.act(act)
      for (let i = 0; i < 150; i++) {
        a.step(i % 40 ? 1 / 60 : .1, i % 50 ? 0 : 900, 0)
        assert.ok(a.out.every(Number.isFinite), key + ' ' + act)
        for (const [slot, n] of Object.entries(a.show)) assert.ok(!slots.has(slot) || n < slots.get(slot), key + ' ' + act + ' ' + slot)
      }
    }
  }
})
