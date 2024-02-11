import { type NextApiResponse } from 'next'

const withExceptionFilter = (
  handler: (req: unknown, res: NextApiResponse) => (Promise<void> | void)
) => {
  return async (
    req: unknown, res: NextApiResponse
  ) => {
    try {
      await handler(req, res)
    } catch (e) {
      res
        .status(500)
        .send({ msg: e.toString() })
    }
  }
}

export { withExceptionFilter }
