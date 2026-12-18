const { AppError } = require('../utils/AppError');

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    path: issue.path.join('.') || 'root',
    issue: issue.message,
  }));
}

function validate(schemas = {}) {
  return (req, _res, next) => {
    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        return next(
          new AppError('Invalid route parameters', {
            statusCode: 400,
            code: 'VALIDATION_ERROR',
            details: formatZodIssues(parsed.error.issues),
          }),
        );
      }
      req.params = parsed.data;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        return next(
          new AppError('Invalid query parameters', {
            statusCode: 400,
            code: 'VALIDATION_ERROR',
            details: formatZodIssues(parsed.error.issues),
          }),
        );
      }
      req.query = parsed.data;
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError('Invalid request body', {
            statusCode: 400,
            code: 'VALIDATION_ERROR',
            details: formatZodIssues(parsed.error.issues),
          }),
        );
      }
      req.body = parsed.data;
    }

    return next();
  };
}

module.exports = { validate };
