import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { AuthModule } from './auth/auth.module';
import configuration from './config/configuration';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from './user/user.module';
import { ThrottlerModule, minutes } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { RolesGuard } from './guard/roles.guard';
import { AccessTokenGuard } from './guard/access-token.guard';
import { WalletModule } from './wallet/wallet.module';
import { CatchEverythingFilter } from './filter/catch-everything.filter';
import { TransactionModule } from './transaction/transaction.module';
import { CustomThrottlerGuard } from './guard/custom-throttler.guard';
import { RedisModule } from './redis/redis.module';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    CacheModule.register({
      isGlobal: true,
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('database.host'),
        port: configService.get('database.port'),
        username: configService.get('database.username'),
        password: configService.get('database.password'),
        database: configService.get('database.database'),
        autoLoadEntities: true,
      }),
      inject: [ConfigService],
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const ttl = Number(config.get('rateLimit.ttl'));
        const limit = Number(config.get('rateLimit.limit'));
        const host = String(config.get('redis.host'));
        const port = Number(config.get('redis.port'));
        return {
          throttlers: [
            {
              ttl: minutes(ttl),
              limit,
            },
          ],
          storage: new ThrottlerStorageRedisService({
            host,
            port,
          }),
        };
      },
    }),
    AuthModule,
    UserModule,
    WalletModule,
    TransactionModule,
    RedisModule,
  ],
  controllers: [AppController, AuthController],
  providers: [
    AppService,
    AuthService,
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: AccessTokenGuard,
      // useClass: AccessTokenGuard,
    },
    AccessTokenGuard,
    {
      provide: APP_FILTER,
      useClass: CatchEverythingFilter,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ClassSerializerInterceptor,
    },
  ],
})
export class AppModule {}
