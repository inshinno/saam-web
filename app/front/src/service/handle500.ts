import { NextApiHandler, NextApiRequest, NextApiResponse } from 'next'

const withExceptionFilter = (
  handler: NextApiHandler
) => {
  return function (
    req: NextApiRequest,
    res: NextApiResponse
  ) {
    try {
      return handler(req, res)
    } catch (e) {
      return res
        .status(500)
        .send({ msg: 'internal error' })
    }
  }
}

export default withExceptionFilter
