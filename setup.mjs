import fs from 'node:fs'
import { pbkdf2Sync, randomBytes } from 'node:crypto'

if (!fs.existsSync('wrangler.jsonc')) {
  fs.copyFileSync('wrangler.example.jsonc', 'wrangler.jsonc', fs.constants.COPYFILE_EXCL)
}
if (!fs.existsSync('.env')) {
  fs.writeFileSync('.env', 'WHATSAPP=\n', { flag: 'wx', mode: 0o600 })
  console.log('Set WHATSAPP in .env before running the storefront.')
}
if (!fs.existsSync('.dev.vars')) {
  const password = randomBytes(24).toString('base64url')
  const salt = randomBytes(16).toString('hex')
  const key = pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('base64')
  fs.mkdirSync('private', { recursive: true, mode: 0o700 })
  fs.writeFileSync('private/admin.txt', password, { flag: 'wx', mode: 0o600 })
  fs.writeFileSync('.dev.vars', 'ADMIN_VERIFIER="' + salt + ':' + key + '"\n', { flag: 'wx', mode: 0o600 })
  console.log('Your local password is in private/admin.txt. Store it in a password manager.')
}

