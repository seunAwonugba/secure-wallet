export interface RedisWithCacheInterface {
  get(key: string);
  set(key: string, value: string);
  delete(key: string);
  setWithExpiry(key: string, value: string, expiry: number);
  getCache(key: string);
  setCache(key: string, value: string);
  setCacheWithExpiry(key: string, value: string, expiry: number);
  deleteCache(key: string);
  clearCacheEntire();
}
