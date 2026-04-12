import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { INSUFFICIENT_BALANCE } from '../src/constant/constants';

describe('Negative Balance Prevention', () => {
  let app: INestApplication;

  const walletId = '0beb1498-f0c2-4f5b-aca6-23b51e548084';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  it('should prevent debit that results in negative balance', async () => {
    const payload = {
      walletId,
      type: 'debit',
      amount: 1000, // intentionally higher than balance
      idempotencyKey: 'negative-balance-test',
    };

    const res = await request(app.getHttpServer())
      .post('/transactions')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.statusCode).toBe(400);
    expect(res.body.message).toBe(INSUFFICIENT_BALANCE);
  });

  afterAll(async () => {
    await app.close();
  });
});
