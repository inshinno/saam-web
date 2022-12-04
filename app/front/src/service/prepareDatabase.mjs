#!/usr/bin/node

import { spawnSync } from 'child_process'
import fs from 'fs'
import Vibrant from 'node-vibrant'
import path from 'path'

const argv = process.argv.slice(2)
const [id, dirPath, videoPath, subtitlePath] = argv
console.log({ id, dirPath, videoPath, subtitlePath })

let newRecord = JSON.parse(await new Promise((resolve) => {
  const cin = process.stdin
  const chunks = []

  cin.on('data', (chunk) => {
    chunks.push(chunk)
  })

  cin.on('end', () => {
    resolve(Buffer.concat(chunks))
  })
}))
console.log(newRecord)

// process.exit(0)

// === check input validity ===

if (id == null) throw new Error('invalid parameter: id')
if (dirPath == null) throw new Error('invalid parameter: dirPath')
if (videoPath == null) throw new Error('invalid parameter: videoPath')

const requiredRecordKeys = [
  'name', 'original_url', 'likes', 'ip', 'date'
]
for (const key of requiredRecordKeys) {
  if (newRecord[key] == null) {
    throw new Error(`invalid record, missing key ${key}`)
  }
}

if (fs.existsSync(dirPath)) {
  throw new Error('database folder exists')
}

// === move files ===

const catalogFilePath = path.resolve(path.dirname('.'), 'database/catalog.json')

fs.mkdirSync(dirPath, { recursive: true })
process.chdir(dirPath)

fs.renameSync(videoPath, './clip')

if (newRecord.has_subtitle === true) {
  fs.renameSync(subtitlePath, './caption.srt')
}

// === get metadata ===

const framerate = (
  spawnSync('ffprobe',
    [
      '-v', '0', '-of', 'csv=p=0', '-select_streams', 'v:0',
      '-show_entries', 'stream=r_frame_rate', 'clip'
    ]
  ).stdout.toString().split('/').map(it => parseInt(it))
)

const bitrate = (
  parseInt(spawnSync('ffprobe',
    [
      '-v', '0', '-of', 'csv=p=0', '-select_streams', 'v:0',
      '-show_entries', 'stream=bit_rate', 'clip'
    ]
  ).stdout.toString())
)

// === extract frames ===

spawnSync('ffmpeg', ['-r', '1', '-i', 'clip', '-r', '1', './%d.jpg'])
spawnSync('ffmpeg', ['-i', 'clip', './wave.mp3'])

let lastFrame = 0
while (fs.existsSync(`./${lastFrame + 1}.jpg`)) lastFrame++
if (lastFrame === 0) throw new Error('no frames extracted from the video')

// === preview ===

const previewPos = 1 / 3
const previewTime = lastFrame / (framerate[0] / framerate[1]) * previewPos

spawnSync('ffmpeg', [
  '-ss', `${previewTime}s`, '-i', 'clip', '-vf',
  'scale=\'min(640,iw)\':min\'(999,ih)\':force_original_aspect_ratio=decrease',
  '-frames:v', '1', './cover.jpg'
])

const palette = await Vibrant.from('./cover.jpg').getPalette()
const pickedHues = (
  Object.values(palette)
    .map(it => [it._population, (it._hsl?.[0] * 360) | 0])
    .sort((a, b) => b[0] - a[0])
)
const vibrantHue = (
  pickedHues
    ?.[1] // the second most popular color's
    ?.[1] // hue
  // (usually the color of the main element in the foreground of the preview)
)

// === write new catalog ===

newRecord = {
  ...newRecord,
  framerate,
  original_bitrate: bitrate,
  last_frame: lastFrame,
  vibrant_hue: vibrantHue
}

const prevCatalog = JSON.parse(fs.readFileSync(catalogFilePath).toString())
const newCatalog = { ...prevCatalog, [id]: newRecord }

fs.writeFileSync(
  catalogFilePath,
  JSON.stringify(newCatalog, null, 4)
)
