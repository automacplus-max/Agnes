import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync('index.html','utf8')
assert(html.includes('class="atlas"'))
assert(!html.includes('<nav'))
assert.equal(html.match(/contenteditable="true"/g).length,1)
assert(!readFileSync('app.js','utf8').includes('localStorage'))

