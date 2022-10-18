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

      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': stats.size,
        'Cache-Control': 'max-age=604800'
      })

      const downloadStream = fs.createReadStream(filePath)
      await new Promise((resolve) => {
        downloadStream.pipe(res)
        downloadStream.on('end', resolve)
      })
    }
  )

export default makeGetFileFn
