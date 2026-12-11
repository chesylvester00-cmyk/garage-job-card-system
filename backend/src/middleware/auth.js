const jwt = require('jsonwebtoken');
const httpError = require('./httpError');

function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(httpError(401, 'Login required'));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role, customer_id: payload.customer_id || null };
    return next();
  } catch {
    return next(httpError(401, 'Invalid or expired token'));
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(httpError(403, 'You are not allowed to do this'));
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
