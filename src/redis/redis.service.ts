import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { RedisWithCacheInterface } from '../interfaces/redis.interface';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy, RedisWithCacheInterface {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject('RedisClient') private readonly redisClient: Redis,
  ) {}

  onModuleDestroy(): void {
    this.redisClient.disconnect();
  }

  async get(key: string) {
    return this.redisClient.get(key);
  }

  async set(key: string, value: string) {
    await this.redisClient.set(key, value);
  }

  async delete(key: string) {
    await this.redisClient.del(key);
  }

  async setWithExpiry(key: string, value: string, expiry: number) {
    return await this.redisClient.set(key, value, 'EX', expiry);
  }

  async getCache(key: string) {
    return this.cacheManager.get(key);
  }

  async setCache(key: string, value: string) {
    return this.cacheManager.set(key, value);
  }

  //   TTL in milliseconds
  async setCacheWithExpiry(key: string, value: string, expiry: number) {
    return this.cacheManager.set(key, value, expiry);
  }

  async deleteCache(key: string) {
    await this.cacheManager.del(key);
  }

  async clearCacheEntire() {
    await this.cacheManager.clear();
  }
}
