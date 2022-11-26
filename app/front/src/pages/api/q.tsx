import { NextApiRequest, NextApiResponse } from 'next'

import { listCatalog } from '../../service/catalog'
import { withExceptionFilter } from '../../service/handle500'
import { CatalogList } from '../../service/responses'

const listFn = async (
  req: NextApiRequest, res: NextApiResponse<CatalogList>
): Promise<void> => {
  const s = Array.isArray(req.query.s) ? req.query.s[0] : req.query.s

  return res.send(listCatalog(s))
}

export default withExceptionFilter(listFn)
