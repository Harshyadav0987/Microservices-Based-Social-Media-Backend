const AppError = require("./AppError");

class ConflictError extends AppError {
  constructor(message = "Conflict with current state") {
    super(message, 409);
  }
}

module.exports = ConflictError;
