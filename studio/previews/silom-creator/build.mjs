import { closeSync, copyFileSync, cpSync, existsSync, mkdirSync, openSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assemble } from './assemble.mjs'
import './prepare.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const creator = process.env.COCOS_CREATOR_388 || 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe'
if (!existsSync(creator)) throw Error('Point COCOS_CREATOR_388 at CocosCreator.exe version 3.8.8')
const sandbox = join(tmpdir(), 'SilomSplash-388')
const project = join(sandbox, 'project')
const config = join(project, 'web-mobile.json')
const name = join(project, 'package.json')
const uuid = file => JSON.parse(readFileSync(file, 'utf8')).uuid
if (existsSync(project) && (!existsSync(name) || uuid(name) !== uuid(join(here, 'package.json')))) {
  throw Error('A different project exists at ' + project)
}
mkdirSync(project, { recursive: true })
// Keep Creator import caches and build products out of the editable sources.
for (const file of ['package.json', 'tsconfig.json', 'web-mobile.json']) {
  copyFileSync(join(here, file), join(project, file))
}
for (const dir of ['assets', 'settings']) {
  cpSync(join(here, dir), join(project, dir), { recursive: true })
}
const log = join(sandbox, 'creator-build.log')
const fd = openSync(log, 'w')
console.log('Cocos Creator 3.8.8 · web-mobile\n' + log)
const result = spawnSync(creator, ['--project', project, '--build', 'configPath=' + config + ';platform=web-mobile'],
  { cwd: project, stdio: ['ignore', fd, fd], windowsHide: true })
closeSync(fd)
if (result.error) throw result.error
if (result.status !== 36) throw Error('Creator exit ' + result.status + '. See ' + log)
assemble(resolve(project, 'build/web-mobile'))
