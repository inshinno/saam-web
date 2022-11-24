import { NextApiRequest, NextApiResponse } from 'next'

import { catalog, saveCatalog } from '../../../service/catalog'
import { withExceptionFilter } from '../../../service/handle500'
import { ResponseError, ResponseOk } from '../../../service/responses'

const deleteFn = async (
  req: NextApiRequest, res: NextApiResponse<ResponseOk | ResponseError>
): Promise<void> => {
  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id
  const c = catalog(id)
  if (id == null || c == null) {
    return res.status(404).send({ msg: 'not exist' })
  }

  saveCatalog(id, { recycled: true })

  return res.send({ msg: 'ok' })
}

export default withExceptionFilter(deleteFn)
