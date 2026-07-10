const AppError = require("./AppError");

/**
 * Distinct from UnauthorizedError: 401 means "we don't know who you
 * are" (bad/missing credentials); 403 means "we know who you are, but
 * you're not allowed to do this right now" - e.g. account locked out.
 */
class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(message, 403);
  }
}

module.exports = ForbiddenError;
