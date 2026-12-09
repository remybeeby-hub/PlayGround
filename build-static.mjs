import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const projectDir = dirname(fileURLToPath(import.meta.url))
const sourcePath = resolve(projectDir, 'app/index.html')
const outputPath = resolve(projectDir, 'dist/index.html')
const source = readFileSync(sourcePath, 'utf8')

// Keep the game source untouched; correct its duplicate lexical declaration in
// the deployable copy so the browser can parse and render the game.
const broken = 'let type=o.type,h={core:58,hab:40,power:44,mine:48,barracks:52,turret:36}[type]||36,w=31*z,h=h*z,max='
const corrected = 'let type=o.type,baseH={core:58,hab:40,power:44,mine:48,barracks:52,turret:36}[type]||36,w=31*z,h=baseH*z,max='
const matches = source.split(broken).length - 1
if (matches !== 1) {
  throw new Error(`Expected one known duplicate declaration in ${sourcePath}; found ${matches}`)
}

writeFileSync(outputPath, source.replace(broken, corrected))
console.log(`Built ${outputPath}`)
