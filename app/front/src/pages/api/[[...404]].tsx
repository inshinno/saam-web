import { NextApiRequest, NextApiResponse } from 'next'

import { ResponseError } from '../../service/responses'

const apiNotFound = (
  _: NextApiRequest, res: NextApiResponse<ResponseError>
): void => {
  res.status(404).send({ msg: 'not such api' })
}

export default apiNotFound
