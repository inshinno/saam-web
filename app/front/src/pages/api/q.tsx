import { NextApiRequest, NextApiResponse } from 'next'

import { listCatalog } from '../../service/catalog'
import { withExceptionFilter } from '../../service/handle500'
import { CatalogList } from '../../service/responses'

const listFn = async (
  _req: NextApiRequest, res: NextApiResponse<CatalogList>
): Promise<void> => (
  res.send(listCatalog())
)

export default withExceptionFilter(listFn)
