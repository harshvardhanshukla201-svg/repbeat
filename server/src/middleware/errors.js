import mongoose from 'mongoose';

/** An expected error with an HTTP status and a message that is safe to show users. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function requireValidId(req, res, next, id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid id');
  next();
}

export function notFound(req, res, next) {
  next(new ApiError(404, `No route for ${req.method} ${req.path}`));
}

// Every failed request ends up here, so all errors share one shape:
// { error: { message, fields? } }
// Express recognises an error handler by its four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof mongoose.Error.ValidationError) {
    const fields = {};
    for (const [name, problem] of Object.entries(err.errors)) {
      // The parent "blocks" error only repeats the errors of its own fields.
      if (problem instanceof mongoose.Error.ValidationError) continue;
      fields[name] = problem.name === 'CastError' ? 'This value is not valid' : problem.message;
    }
    const message = Object.values(fields)[0] ?? 'Some values are not valid';
    return res.status(400).json({ error: { message, fields } });
  }

  // ApiError, plus body-parser errors such as malformed JSON.
  if (err instanceof ApiError || (err.status >= 400 && err.status < 500)) {
    const message = err.type === 'entity.parse.failed' ? 'Request body is not valid JSON' : err.message;
    return res.status(err.status).json({ error: { message } });
  }

  console.error(err);
  return res.status(500).json({ error: { message: 'Something went wrong on the server' } });
}
