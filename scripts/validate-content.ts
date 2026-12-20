// Stage 0 placeholder: checks only that every content file parses as JSON.
// Stage 1 replaces this with zod schemas, broken-link and duplicate checks (docs/SPEC.md).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..', 'content')

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return jsonFiles(path)
    return name.endsWith('.json') ? [path] : []
  })
}

const files = jsonFiles(root)
let errors = 0
for (const file of files) {
  try {
    JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    errors++
    console.error(`✗ ${file}: ${(e as Error).message}`)
  }
}
console.log(`validate-content: ${files.length} files, ${errors} errors`)
process.exit(errors ? 1 : 0)
