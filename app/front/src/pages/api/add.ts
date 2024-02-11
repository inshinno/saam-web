import { fork } from 'child_process'
import formidable from 'formidable'
import fs from 'fs'
import { type IncomingMessage } from 'http'
import { type NextApiResponse } from 'next'
import { createRouter } from 'next-connect'
import { EOL } from 'os'
import path from 'path'

import { SchemePattern } from '../../components/Player/InfoCard/RepostLinks'
import { getRequestIpAddress } from '../../imports/cc_template/realAddress'
import { getNewId } from '../../service/catalog'
import { withExceptionFilter } from '../../service/handle500'
import { type UploadFormData, type ResponseError, type ResponseOk } from '../../service/interface'

export const config = {
  api: {
    bodyParser: false
  }
}

const uploadDir = path.resolve(path.dirname('.'), '.next/incoming')

const form = formidable({
  maxFieldsSize: 2097152, // 2M
  maxFileSize: 104857600, // 100M
  multiples: true,
  allowEmptyFiles: true,
  uploadDir
})

if (!(fs.existsSync(uploadDir))) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

type MultipartRequest = IncomingMessage & {
  err: Error & { statusCode?: number } | null
  files: formidable.Files<string>
  body: formidable.Fields<string>
}

const addFn = createRouter<MultipartRequest, NextApiResponse<ResponseOk | ResponseError>>()
addFn.use(async (req, _res, next) => {
  // multipartFormParser

  const contentType = req.headers['content-type']
  if (contentType != null && contentType.includes('multipart/form-data')) {
    form.parse(req, (err, fields, files) => {
      if (err == null) {
        req.body = fields // sets the body field in the request object
        req.files = files // sets the files field in the request object
      } else {
        req.err = err
      }
      next() // continues to the next middleware or to the route
    })
  } else {
    next()
  }
})

const normNumber = (fieldData?: string): number => {
  const ans = parseInt(fieldData ?? '')
  return Number.isNaN(ans) ? 0 : ans
}

const normString = (fieldData?: string): string | null => {
  if (fieldData == null || fieldData === '') return null
  return fieldData
}

const normStringArray = (fieldData?: string[]): string[] => {
  if (fieldData == null) return []
  return fieldData.filter(it => it != null && it !== '')
}

addFn.post(withExceptionFilter((
  req: MultipartRequest, res: NextApiResponse<ResponseOk | ResponseError>
): void => {
  if (req.err != null) {
    res.status(req.err.statusCode ?? 400).send({ msg: req.err.message })
    return
  }

  type BodyType = {
    [P in keyof UploadFormData]?: Array<FlatArray<Exclude<UploadFormData[P], undefined>, 1>>
  }
  const data = req.body as BodyType

  // check video file
  const videoFileData = [req.files.file].flat()[0]
  if (videoFileData == null) {
    res.status(400).send({ msg: 'no file uploaded' })
    return
  }

  // make record
  const subtitle = normString(data.subtitle?.[0])
  const record = {
    name: normString(data.name?.[0]) ?? videoFileData.originalFilename,
    original_url: normStringArray(data.original_url).map(
      it => SchemePattern.test(it) ? it : 'http://' + it
    ),
    likes: normNumber(data.likes?.[0] as string | undefined),
    uploader: normString(data.uploader?.[0]) ?? undefined,
    ip: getRequestIpAddress(req),
    date: new Date().toISOString(),
    notes: normString(data.notes?.[0]) ?? undefined,
    has_subtitle: subtitle != null || undefined
  }

  if (record.name == null) {
    res.status(400).send({ msg: 'missing name field' })
    return
  }
  for (const [key, limit] of [['name', 70], ['notes', 140], ['uploader', 50]]) {
    if (record[key] != null && record[key].length > limit) {
      res.status(400).send({ msg: `field too long: ${key}` })
      return
    }
  }

  // start decoding

  const subtitlePath = videoFileData.filepath + '.srt'
  if (subtitle != null) {
    fs.writeFileSync(subtitlePath, subtitle)
  }

  const id = getNewId()
  const worker = fork(
    path.resolve(
      path.dirname('.'), 'src/service/prepareDatabase.mjs'
    ),
    [
      id,
      path.resolve(
        path.dirname('.'), `database/${encodeURIComponent(id)}`
      ),
      videoFileData.filepath
    ].concat(
      subtitle != null ? [subtitlePath] : []
    ),
    {
      stdio: ['pipe', process.stdout, process.stderr, 'ipc']
    }
  )
  worker.stdin?.write(JSON.stringify(record))
  worker.stdin?.end(EOL)

  res.send({ msg: 'ok' })
}))

export default addFn.handler()
