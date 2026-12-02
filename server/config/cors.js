const ApiError = require('../utils/ApiError');

function getCorsOptions() {
  const rawOrigins = process.env.CLIENT_URL || 'http://localhost:5173';
  const allowedOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    origin(origin, callback) {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : origin;
      const isVercelPreviewOrProd =
        normalizedOrigin && /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(normalizedOrigin);

      if (
        !normalizedOrigin ||
        allowedOrigins.includes(normalizedOrigin) ||
        allowedOrigins.includes('*') ||
        isVercelPreviewOrProd
      ) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `CORS policy: origin ${origin} is not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

module.exports = { getCorsOptions };
