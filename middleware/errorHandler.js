/**
 * Standard JSON Response Envelope Helpers & Centralized Error Handler
 *
 * Contract:
 * {
 *   "success": true | false,
 *   "message": "...",
 *   "data": { ... },
 *   "pagination": { "total": 50, "page": 1, "limit": 10, "totalPages": 5 }
 * }
 */

function sendSuccess(res, data = null, message = 'Operation successful', statusCode = 200, pagination = null) {
  const response = {
    success: true,
    message,
    data
  };

  if (pagination) {
    response.pagination = pagination;
  }

  return res.status(statusCode).json(response);
}

function sendError(res, message = 'An error occurred', statusCode = 500, errors = null) {
  const response = {
    success: false,
    message,
    data: errors ? { errors } : null
  };

  return res.status(statusCode).json(response);
}

function errorHandler(err, req, res, next) {
  console.error('[SERVER ERROR]', err);

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 'File size exceeds the 10MB limit.', 400);
    }
    return sendError(res, `Upload error: ${err.message}`, 400);
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return sendError(res, 'Invalid or expired authentication token.', 401);
  }

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  const message = err.message || 'Internal Server Error';

  return sendError(res, message, statusCode, process.env.NODE_ENV === 'development' ? err.stack : null);
}

module.exports = {
  sendSuccess,
  sendError,
  errorHandler
};
