import { Test, TestingModule } from '@nestjs/testing';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';

describe('TransactionController', () => {
  let transactionController: TransactionController;
  let transactionService: TransactionService;

  // beforeEach(async () => {
  //   const module: TestingModule = await Test.createTestingModule({
  //     controllers: [TransactionController],
  //   }).compile();

  //   transactionController = module.get<TransactionController>(
  //     TransactionController,
  //   );
  // });

  const mockTransactionService = {
    createTransaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionController],
      providers: [TransactionService],
      // providers: [
      //   {
      //     provide: TransactionService,
      //     useValue: mockTransactionService,
      //   },
      // ],
    }).compile();

    transactionController = module.get<TransactionController>(
      TransactionController,
    );

    transactionService = module.get<TransactionService>(TransactionService);
  });

  describe('getTransactions', () => {
    it('should return paginated transactions', async () => {
      const mockQuery = {
        page: 1,
        limit: 10,
      };

      const serviceResult = {
        data: [
          {
            id: '1',
            amount: '10',
          },
        ],
        meta: {
          itemsPerPage: 10,
          totalItems: 1,
          currentPage: 1,
          totalPages: 1,
          sortBy: [],
        },
        links: {
          current: 'http://localhost',
        },
      };

      const expectedResponse = {
        success: true,
        data: serviceResult,
        statusCode: 200,
      };

      jest
        .spyOn(transactionService, 'getTransactions')
        .mockResolvedValue(serviceResult as any);

      const result = await transactionController.getTransactions(mockQuery);

      expect(result).toEqual(expectedResponse);
    });
  });

  it('should be defined', () => {
    expect(transactionController).toBeDefined();
  });
});
