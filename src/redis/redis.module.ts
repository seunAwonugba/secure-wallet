import { Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import { redisClientFactory } from './client';

@Module({
  providers: [RedisService, redisClientFactory],
  exports: [RedisService],
})
export class RedisModule {}
