import { execSync } from 'node:child_process'
import { accessSync, cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const local = path => fileURLToPath(new URL(path, import.meta.url))
accessSync(local('../build/icon.png'))
execSync('npm run build', { cwd: local('../../frontend'), stdio: 'inherit' })
const target = local('../app-dist')
rmSync(target, { recursive: true, force: true })
cpSync(local('../../frontend/dist'), target, { recursive: true })
