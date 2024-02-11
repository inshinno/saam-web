import { type NextApiRequest, type NextApiResponse } from 'next'

import { listCatalog } from '../../service/catalog'
import { withExceptionFilter } from '../../service/handle500'
import { type CatalogResponse } from '../../service/interface'

const listFn = async (
  req: NextApiRequest, res: NextApiResponse<CatalogResponse>
): Promise<void> => {
  const s = Array.isArray(req.query.s) ? req.query.s[0] : req.query.s
  const afterId = Array.isArray(req.query.afterId) ? req.query.afterId[0] : req.query.afterId

  res.send(listCatalog(s, afterId, 10))
}

export default withExceptionFilter(listFn)
