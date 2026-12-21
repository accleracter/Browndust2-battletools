'use strict'
const fs = require('node:fs')
const {createHash} = require('node:crypto')
const labels = require('./labels.json')

// A clean checkout works without any third-party artwork. To match the
// release UI, supply this version's offline HTML. Read JSON only, never run it.
module.exports = function artwork(releasePage) {
  if (releasePage) {
    const bytes = fs.readFileSync(releasePage)
    const hash = createHash('sha256').update(bytes).digest('hex')
    if (hash !== 'f3666ac0e310f677dd0107c8357c7e73569061239ee5d67abc076c335d720f54')
      throw Error('请使用 5.5.0 发行页中原始的离线 HTML 文件。')
    const record = bytes.toString('utf8').match(/^const art=(\{[^\n]+\});$/m)
    if (!record) throw Error('未找到对应版本的装备图标。')
    return JSON.parse(record[1])
  }
  return Object.fromEntries(Object.entries(labels).map(([id, name]) => {
    const lines = name.length > 3 ? [name.slice(0, 3), name.slice(3)] : [name]
    const text = lines.map((line, i) => '<text x="48" y="' + (lines.length === 1 ? 56 : 42 + i * 28) + '">' + line + '</text>').join('')
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" text-anchor="middle" font-family="sans-serif" font-size="23" fill="#e2edf8">' + text + '</svg>'
    return [id, [name, 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')]]
  }))
}
