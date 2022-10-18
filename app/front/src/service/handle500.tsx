import { NextApiRequest, NextApiResponse, NextApiHandler } from 'next'

const withExceptionFilter = (
  handler: NextApiHandler
) => {
  return function (
    req: NextApiRequest,
    res: NextApiResponse
  ) {
    try {
      // impl
      return handler(req, res)
    } catch (e) {
      return res
        .status(500)
        .send({ msg: 'internal error' })
    }
  }
}

export default withExceptionFilter
