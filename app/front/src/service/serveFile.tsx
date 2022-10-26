import { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import { getServerPath } from './catalog'
import withExceptionFilter from './handle500'

type GetFileFnType = (req: NextApiRequest, res: NextApiResponse) => void

const makeGetFileFn =
  (mime: string, fileName: string): GetFileFnType => withExceptionFilter(
    async (
      req: NextApiRequest, res: NextApiResponse
    ): Promise<void> => {
      const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id
      if (id == null) {
        return res.status(404).send({ msg: 'not exist' })
      }

      const filePath = getServerPath(id, fileName)
      if (!fs.existsSync(filePath)) {
        return res.status(404).send({ msg: 'not exist' })
      }

      const stats = fs.statSync(filePath)
      const range = req.headers.range

      const commonHeaders = {
        'Content-Type': mime,
        'Cache-Control': 'max-age=604800'
      }

      if (range == null) {
        res.writeHead(200, {
          'Content-Length': stats.size,
          ...commonHeaders
        })

        const downloadStream = fs.createReadStream(filePath)
        await new Promise((resolve) => {
          downloadStream.pipe(res)
          downloadStream.on('end', resolve)
        })
      } else {
        const matches = range.match(/^bytes=(\d*)-(\d*)$/)
        if (matches == null || matches.length < 3) {
          return res.status(400).send({ msg: 'invalid ranges' })
        }

        const [, startStr, endStr] = matches
        let start = parseInt(startStr, 10)
        let end = parseInt(endStr, 10)

        if (!Number.isNaN(start) && Number.isNaN(end)) {
          end = stats.size - 1
        }
        if (Number.isNaN(start) && !Number.isNaN(end)) {
          start = stats.size - end
          end = stats.size - 1
        }

        if (start >= stats.size || end >= stats.size) {
          res.writeHead(
            416, {
              'Content-Range': `bytes */${stats.size}`
            }
          )
          return
        }

        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stats.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          ...commonHeaders
        })

        const downloadStream = fs.createReadStream(filePath, { start, end: end + 1 })
        await new Promise((resolve) => {
          downloadStream.pipe(res)
          downloadStream.on('end', resolve)
        })
      }
    }
  )

export default makeGetFileFn
