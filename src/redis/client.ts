import * as dotenv from 'dotenv';
dotenv.config();
import { BadRequestException, FactoryProvider } from '@nestjs/common';
import { Redis } from 'ioredis';

export const redisClientFactory: FactoryProvider<Redis> = {
  provide: 'RedisClient',
  useFactory: () => {
    const redisInstance = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT) || 6379,
    });

    redisInstance.on('connect', () => {
      // console.log('🟡 Redis connecting...');
    });

    redisInstance.on('ready', () => {
      console.log('🟢 Redis connected and ready!');
    });

    redisInstance.on('error', (e) => {
      throw new BadRequestException(`Redis connection failed: ${e}`);
    });

    return redisInstance;
  },
  inject: [],
};
