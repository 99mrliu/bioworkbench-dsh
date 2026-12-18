import { mkdirSync, copyFileSync } from 'node:fs'
mkdirSync('lib/client', { recursive: true })
copyFileSync('src/client/index.js', 'lib/client/index.js')
console.log('client copied to lib/client/index.js')