import { type NextApiRequest, type NextApiResponse } from 'next'

import { catalog, saveCatalog } from '../../../service/catalog'
import { withExceptionFilter } from '../../../service/handle500'
import { type NewLikes, type ResponseError } from '../../../service/interface'

const rateFn = async (
  req: NextApiRequest, res: NextApiResponse<NewLikes | ResponseError>
): Promise<void> => {
  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id
  const c = catalog(id)
  if (id == null || c == null) {
    res.status(404).send({ msg: 'not exist' }); return
  }

  const r = c.likes
  let dr = 0

  try {
    if (req.query.dr == null) throw new Error('missing dr param')
    dr = parseInt(Array.isArray(req.query.dr) ? req.query.dr[0] : req.query.dr)
    if (dr > 2 || dr < -2 || dr === 0) throw new Error('dr out of range')
  } catch {
    res.status(400).send({ msg: 'illegal dr param' }); return
  }

  saveCatalog(id, { likes: r + dr })

  res.send({ newLikes: r + dr })
}

export default withExceptionFilter(rateFn)
