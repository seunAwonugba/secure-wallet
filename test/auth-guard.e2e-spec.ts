import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication, ExecutionContext } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { AccessTokenGuard } from '../src/guard/access-token.guard';

describe('Wallet Access Control (RBAC)', () => {
  let app: INestApplication;

  // we'll override this dynamically per test
  let mockUser: any;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AccessTokenGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest();
          req.user = mockUser; // inject dynamic user
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  it('should allow user to access their own wallet', async () => {
    mockUser = {
      id: '1bd9aa34-c1e4-4510-87e1-9069d43e0d45',
      role: 'user',
    };

    const res = await request(app.getHttpServer()).get('/wallet').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.userId).toBe(mockUser.id);
  });

  it('should forbid user from accessing admin wallets', async () => {
    mockUser = {
      id: '1bd9aa34-c1e4-4510-87e1-9069d43e0d45',
      role: 'user',
    };

    await request(app.getHttpServer()).get('/wallet/admin').expect(403);
  });

  it('should allow admin to access all wallets', async () => {
    mockUser = {
      id: 'admin-id',
      role: 'admin',
    };

    const res = await request(app.getHttpServer())
      .get('/wallet/admin')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('should return multiple wallets for admin', async () => {
    mockUser = {
      id: 'admin-id',
      role: 'admin',
    };

    const res = await request(app.getHttpServer())
      .get('/wallet/admin')
      .expect(200);

    expect(res.body.data.length).toBeGreaterThan(0);
  });

  afterAll(async () => {
    await app.close();
  });
});
