import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { INSUFFICIENT_BALANCE, TEST_AMOUNT } from '../src/constant/constants';

describe('Concurrent Debit Transactions', () => {
  let app: INestApplication;

  const walletId = '0beb1498-f0c2-4f5b-aca6-23b51e548084';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  it('should allow only one debit (concurrent requests)', async () => {
    const payload1 = {
      walletId,
      type: 'debit',
      amount: TEST_AMOUNT,
      idempotencyKey: 'concurrent-debit-60',
    };

    const payload2 = {
      walletId,
      type: 'debit',
      amount: TEST_AMOUNT,
      idempotencyKey: 'concurrent-debit-6-0',
    };

    const results = await Promise.allSettled([
      request(app.getHttpServer()).post('/transactions').send(payload1),
      request(app.getHttpServer()).post('/transactions').send(payload2),
    ]);

    const success: any[] = [];
    const failed: any[] = [];

    for (const r of results) {
      if (r.status === 'fulfilled') {
        const body = r.value.body;

        if (body.success === true) {
          success.push(body);
        } else {
          failed.push(body);
        }
      } else {
        failed.push(r.reason);
      }
    }

    expect(success).toHaveLength(1);

    expect(failed).toHaveLength(1);

    const successTx = success[0].data.transaction;
    expect(successTx.type).toBe('debit');
    expect(Number(successTx.amount)).toBe(TEST_AMOUNT);

    const failure = failed[0];

    expect(failure.statusCode).toBe(400);
    expect(failure.message).toBe(INSUFFICIENT_BALANCE);
  });

  afterAll(async () => {
    await app.close();
  });
});
