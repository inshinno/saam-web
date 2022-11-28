import { NextApiResponse } from 'next'

const withExceptionFilter = (
  handler: (req: unknown, res: NextApiResponse) => (Promise<void> | void)
) => {
  return async (
    req: unknown, res: NextApiResponse
  ) => {
    try {
      return await handler(req, res)
    } catch (e) {
      return res
        .status(500)
        .send({ msg: e.toString() })
    }
  }
}

export { withExceptionFilter }
