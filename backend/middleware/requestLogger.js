/**
 * Global request logger middleware.
 * Logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms] on response finish.
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${duration} ms]`);
  });
  next();
}

module.exports = requestLogger;
