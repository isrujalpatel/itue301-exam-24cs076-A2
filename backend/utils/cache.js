const NodeCache = require('node-cache');

// In-memory cache with 60-second TTL
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;
