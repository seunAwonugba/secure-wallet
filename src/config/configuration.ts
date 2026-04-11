export default () => ({
  database: {
    host: process.env.DB_HOST_DEV,
    port: process.env.DB_PORT_DEV,
    username: process.env.DB_USERNAME_DEV,
    password: process.env.DB_PASSWORD_DEV,
    database: process.env.DEV_DB,
  },
  rateLimit: {
    ttl: process.env.RATE_LIMIT_MIN,
    limit: process.env.RATE_LIMIT_LIMIT,
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  },
  jwt: {
    accessTokenKey: process.env.ACCESS_TOKEN_KEY,
    refreshTokenKey: process.env.REFRESH_TOKEN_KEY,
  },
  port: process.env.PORT,
  host: process.env.HOST,
  salt: process.env.SALT,
});
