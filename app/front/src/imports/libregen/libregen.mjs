#!/usr/bin/node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const buildManifest = JSON.parse(fs.readFileSync(
  path.dirname(fileURLToPath(import.meta.url)) + '/../../../.next/build-manifest.json', 'utf-8'
))

const listJsFiles = (data) => {
  if (data instanceof Array) {
    return data.map(it => listJsFiles(it)).flat();
  } else if (data instanceof String || typeof data === 'string') {
    return data.endsWith('.js') ? data : [];
  } else {
    return listJsFiles(Object.values(data));
  }
};

const jsFiles = listJsFiles(buildManifest);

let weblabelsHtml = '  <table id=jslicense-labels1>';

for (const file of jsFiles) {
  weblabelsHtml += `
    <tr>
      <td><a href=/ax/saam/_next/${encodeURI(file)}>${file}</a></td>
      <td><a href=http://www.jclark.com/xml/copying.txt>Expat</a></td>
      <td></td>
    </tr>
  `;
}

weblabelsHtml += '</table>';
weblabelsHtml = weblabelsHtml.replace(/^\s*/gm, '');

// console.log(weblabelsHtml);

fs.writeFileSync(
  path.dirname(fileURLToPath(import.meta.url)) + '/../../../.next/static/weblabels.htm',
  weblabelsHtml
);
