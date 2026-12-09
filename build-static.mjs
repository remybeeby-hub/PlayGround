import { copyFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const projectDir = dirname(fileURLToPath(import.meta.url))
const sourcePath = resolve(projectDir, 'app/index.html')
const outputDir = resolve(projectDir, 'dist')
const outputPath = resolve(outputDir, 'index.html')

// This project is a self-contained static app; stage the source without
// rewriting game code during deployment.
mkdirSync(outputDir, { recursive: true })
copyFileSync(sourcePath, outputPath)
console.log(`Built ${outputPath}`)
