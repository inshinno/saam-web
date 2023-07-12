#!/usr/bin/node

import fs, { readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const ccTemplate = readFileSync(path.resolve(dirname, '../cc_template/cc.jinja')).toString()

const buildManifest = JSON.parse(fs.readFileSync(
  path.resolve(dirname, '../../../.next/build-manifest.json'), 'utf-8'
))

const listJsFiles = (data) => {
  if (data instanceof Array) {
    return data.map(it => listJsFiles(it)).flat()
  } else if (data instanceof String || typeof data === 'string') {
    return data.endsWith('.js') ? data : []
  } else {
    return listJsFiles(Object.values(data))
  }
}

const jsFiles = listJsFiles(buildManifest)

let weblabelsHtml = '<table id=jslicense-labels1>'

for (const file of jsFiles) {
  weblabelsHtml += (
    '<tr>' +
    `<td><a href=/ax/saam/_next/${encodeURI(file)}>${file}</a></td>` +
    '<td><a href=http://www.jclark.com/xml/copying.txt>Expat</a></td>' +
    '<td></td>' +
    '</tr>'
  )
}

const resourceMatcher = /(?<=href="|src=")[^"]*?\.(?:css|js)(?=")/g
for (const m of ccTemplate.match(resourceMatcher)) {
  weblabelsHtml += (
    '<tr>' +
    `<td><a href=${encodeURI(m)}>${m}</a></td>` +
    '<td><a href=http://www.jclark.com/xml/copying.txt>Expat</a></td>' +
    '<td></td>' +
    '</tr>'
  )
}

weblabelsHtml += '</table>'

// console.log(weblabelsHtml);

fs.writeFileSync(
  path.resolve(dirname, '../../../.next/static/weblabels.htm'),
  weblabelsHtml
)
