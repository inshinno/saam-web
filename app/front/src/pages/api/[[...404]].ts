import { type NextApiRequest, type NextApiResponse } from 'next'

import { type ResponseError } from '../../service/interface'

const apiNotFound = (
  _: NextApiRequest, res: NextApiResponse<ResponseError>
): void => {
  res.status(404).send({ msg: 'not such api' })
}

export default apiNotFound
