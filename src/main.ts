import { HttpAdapterHost, NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerDocumentOptions,
  SwaggerModule,
} from '@nestjs/swagger';
import { APP_DESC, APP_TITLE } from './constant/constants';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import helmet from 'helmet';
import { UniqueConstraintFilter } from './filter/unique.filter';
import { CatchEverythingFilter } from './filter/catch-everything.filter';
import { updateGlobalConfig } from 'nestjs-paginate';
import { TransactionModule } from './transaction/transaction.module';
import { WalletModule } from './wallet/wallet.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.use(helmet());
  updateGlobalConfig({
    // this is default configuration
    defaultOrigin: undefined,
    defaultLimit: 20,
    defaultMaxLimit: 100,
  });

  const configService = app.get(ConfigService);

  const port = Number(configService.get<number>('port'));
  const host = String(configService.get<string>('host'));

  app.setGlobalPrefix('api/v1');
  const httpAdapterHost = app.get(HttpAdapterHost);

  app.useGlobalFilters(
    new CatchEverythingFilter(httpAdapterHost),
    new UniqueConstraintFilter(),
  );
  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(app.get(Reflector), {}),
  );
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle(APP_TITLE)
    .setDescription(APP_DESC)
    .setVersion('1.0')
    .addServer(`http://localhost:${port}`, 'Local environment')
    .addBearerAuth()
    .build();

  const options: SwaggerDocumentOptions = {
    operationIdFactory: (controllerKey: string, methodKey: string) => methodKey,
    include: [AuthModule, TransactionModule, UserModule, WalletModule],
  };
  const documentFactory = () =>
    SwaggerModule.createDocument(app, config, options);
  SwaggerModule.setup('api', app, documentFactory);

  await app.listen(port, host, () => {
    console.log(
      `⚡️[secure-wallet-sever]: Server is running at http://${host}:${port}`,
    );
  });
}
bootstrap();
