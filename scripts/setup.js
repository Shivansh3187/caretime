import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

if (existsSync('.env')) {
  console.log('Keeping existing .env. Check any missing values against .env.example.')
} else {
  const template = readFileSync('.env.example', 'utf8')
  const settings = template.replace(/^(\w+)=$/gm, (_, key) => {
    const bytes = key === 'SESSION_SECRET' ? 48 : 15
    return key + '=' + randomBytes(bytes).toString('base64url')
  })
  writeFileSync('.env', settings, { flag: 'wx', mode: 0o600 })
  console.log('Created local .env with random secrets. Keep it private.')
}
