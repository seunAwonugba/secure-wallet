import request from 'supertest';
import { Test } from '@nestjs/testing';
import { ExecutionContext, INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { AccessTokenGuard } from '../src/guard/access-token.guard';
import { Request } from 'express';

describe('Transactions', () => {
  let app: INestApplication;
  let transactionService = { getTransactions: () => ['test'] };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AccessTokenGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req: Request = context.switchToHttp().getRequest();
          req.user = {
            id: '0434a247-d794-41e1-8b8b-b01af03d1445',
            email: 'admin@gmail.com',
            role: 'admin',
          }; // Mocked user data
          return true;
        },
      }) // Return true to bypass
      // .overrideProvider(TransactionService)
      // .useValue(transactionService)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  it('/GET transactions', async () => {
    const res = await request(app.getHttpServer())
      .get('/transactions')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('data');
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.meta).toBeDefined();
  });

  afterAll(async () => {
    await app.close();
  });
});
