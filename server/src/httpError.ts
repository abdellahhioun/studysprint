import type { ErrorRequestHandler, Request, Response } from 'express'

/** An error that maps directly onto an HTTP status code. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({ error: 'Not found' })
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message })
    return
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Request body is not valid JSON' })
    return
  }

  // body-parser and friends attach a status (413 payload too large, 415 …).
  const status = (err as { status?: unknown }).status
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ error: err instanceof Error ? err.message : 'Bad request' })
    return
  }

  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
}
