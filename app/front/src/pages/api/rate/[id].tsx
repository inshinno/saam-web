import { NextApiRequest, NextApiResponse } from 'next'

import { catalog, saveCatalog } from '../../../service/catalog'
import { withExceptionFilter } from '../../../service/handle500'
import { NewLikes, ResponseError } from '../../../service/responses'

const rateFn = async (
  req: NextApiRequest, res: NextApiResponse<NewLikes | ResponseError>
): Promise<void> => {
  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id
  const c = catalog(id)
  if (id == null || c == null) {
    return res.status(404).send({ msg: 'not exist' })
  }

  const r = c.likes
  let dr = 0

  try {
    if (req.query.dr == null) throw new Error('missing dr param')
    dr = parseInt(Array.isArray(req.query.dr) ? req.query.dr[0] : req.query.dr)
    if (dr > 2 || dr < -2 || dr === 0) throw new Error('dr out of range')
  } catch {
    return res.status(400).send({ msg: 'illegal dr param' })
  }

  saveCatalog(id, { likes: r + dr })

  return res.send({ newLikes: r + dr })
}

export default withExceptionFilter(rateFn)
