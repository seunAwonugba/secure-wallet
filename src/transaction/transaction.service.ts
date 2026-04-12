import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Transaction } from './transaction.entity';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ICreateTransactionResult,
  ITransaction,
} from '../interfaces/transaction.interface';
import { Wallet } from '../wallet/wallet.entity';
import { Status, TrxType } from '../enum/entity.enum';
import {
  INSUFFICIENT_BALANCE,
  INVALID_TRX_TYPE,
  WALLET_NOT_FOUND,
} from '../constant/constants';
import { paginate, PaginateQuery } from 'nestjs-paginate';
import { RedisService } from '../redis/redis.service';
import { IToken } from '../interfaces/auth.interface';

@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
    private dataSource: DataSource,
    private redisService: RedisService,
  ) {}

  async createTransaction(transaction: ITransaction) {
    const { walletId, type, amount, idempotencyKey } = transaction;

    //solves idempotency
    const cached = await this.redisService.get(idempotencyKey);

    if (cached) {
      return JSON.parse(cached) as ICreateTransactionResult;
    }

    const createTransaction = await this.dataSource.transaction(
      async (manager) => {
        //solves processing duplicate idempotency key
        const getTransactionByIdempotencyKey = await manager.findOne(
          Transaction,
          {
            where: { idempotencyKey },
          },
        );

        if (getTransactionByIdempotencyKey) {
          const walletId = getTransactionByIdempotencyKey.walletId;
          const wallet = await manager.findOneBy(Wallet, { id: walletId });
          return {
            transaction: getTransactionByIdempotencyKey,
            wallet,
          };
        }

        //get wallet
        const getWallet = await manager.findOne(Wallet, {
          where: {
            id: walletId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!getWallet) {
          throw new NotFoundException(WALLET_NOT_FOUND);
        }
        let wallet: Wallet | null;

        switch (type) {
          case TrxType.Credit:
            //increment wallet balance
            await manager.increment(
              Wallet,
              {
                id: walletId,
              },
              'balance',
              amount,
            );
            wallet = await manager.findOneBy(Wallet, {
              id: walletId,
            });
            break;
          //decrement
          case TrxType.Debit:
            //check if user has enough wallet balance before debit
            if (Number(amount) > Number(getWallet.balance)) {
              throw new BadRequestException(INSUFFICIENT_BALANCE);
            }
            //decrement wallet balance
            await manager.decrement(
              Wallet,
              {
                id: walletId,
              },
              'balance',
              amount,
            );

            wallet = await manager.findOneBy(Wallet, {
              id: walletId,
            });
            break;

          default:
            throw new BadRequestException(INVALID_TRX_TYPE);
        }

        //create transaction record
        const transactionPayload = {
          walletId,
          type,
          amount,
          status: Status.Success,
          idempotencyKey,
        };
        const transaction = await manager.save(Transaction, transactionPayload);

        return {
          transaction,
          wallet,
        };
      },
    );
    await this.redisService.setWithExpiry(
      idempotencyKey,
      JSON.stringify(createTransaction),
      86400,
    );

    return createTransaction;
  }

  async getTransaction(id: string) {
    const transaction = await this.transactionRepository.findOne({
      where: {
        id,
      },
    });

    return transaction;
  }

  async getTransactions(query: PaginateQuery, user?: IToken) {
    if (!user) {
      const transaction = paginate(query, this.transactionRepository, {
        sortableColumns: ['type', 'amount', 'status', 'createdAt'],
        nullSort: 'last',
        defaultSortBy: [['createdAt', 'DESC']],
        searchableColumns: ['amount', 'reference', 'status', 'type'],
        filterableColumns: {
          reference: true,
          type: true,
          amount: true,
          status: true,
        },
      });
      return transaction;
    } else {
      const { id } = user;
      //get user
      const getWallet = await this.walletRepository.findOne({
        where: {
          userId: id,
        },
      });

      const walletId = getWallet?.id;

      const transaction = paginate(query, this.transactionRepository, {
        where: {
          walletId,
        },
        sortableColumns: ['type', 'amount', 'status', 'createdAt'],
        nullSort: 'last',
        defaultSortBy: [['createdAt', 'DESC']],
        searchableColumns: ['amount', 'reference', 'status', 'type'],
        filterableColumns: {
          reference: true,
          type: true,
          amount: true,
          status: true,
        },
      });
      return transaction;
    }
  }

  async getTransactionsByUserId() {
    const transaction = await this.transactionRepository.find();

    return transaction;
  }
}
