import { ApiError } from '../utils/http.js';

export const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new ApiError(400, `${details[0].field ? details[0].field + ': ' : ''}${details[0].message}`, details));
    }
    req[source] = result.data;
    next();
  };
