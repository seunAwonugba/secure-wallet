import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';

describe('Idempotency - Transactions', () => {
  let app: INestApplication;

  const walletId = '0beb1498-f0c2-4f5b-aca6-23b51e548084';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  it('should return same transaction for same idempotency key', async () => {
    const payload = {
      walletId,
      type: 'debit',
      amount: 5,
      idempotencyKey: 'idem-test-123',
    };

    // First request
    const res1 = await request(app.getHttpServer())
      .post('/transactions')
      .send(payload)
      .expect(201);

    // Second request (same idempotency key)
    const res2 = await request(app.getHttpServer())
      .post('/transactions')
      .send(payload)
      .expect(201);

    const tx1 = res1.body.data.transaction;
    const tx2 = res2.body.data.transaction;

    const wallet1 = res1.body.data.wallet;
    const wallet2 = res2.body.data.wallet;

    expect(tx1.id).toBe(tx2.id);
    expect(tx1.reference).toBe(tx2.reference);
    expect(tx1.idempotencyKey).toBe(tx2.idempotencyKey);

    expect(wallet1.balance).toBe(wallet2.balance);

    expect(Number(tx1.amount)).toBe(5);
  });

  afterAll(async () => {
    await app.close();
  });
});
