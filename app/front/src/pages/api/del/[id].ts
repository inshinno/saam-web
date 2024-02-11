import { type NextApiRequest, type NextApiResponse } from 'next'

import { catalog, saveCatalog } from '../../../service/catalog'
import { withExceptionFilter } from '../../../service/handle500'
import { type ResponseError, type ResponseOk } from '../../../service/interface'

const deleteFn = async (
  req: NextApiRequest, res: NextApiResponse<ResponseOk | ResponseError>
): Promise<void> => {
  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id
  const c = catalog(id)
  if (id == null || c == null) {
    res.status(404).send({ msg: 'not exist' }); return
  }

  saveCatalog(id, { recycled: true })

  res.send({ msg: 'ok' })
}

export default withExceptionFilter(deleteFn)
