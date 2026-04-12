import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Transaction } from './transaction.entity';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { ITransaction } from '../interfaces/transaction.interface';
import { Wallet } from '../wallet/wallet.entity';
import { Status, TrxType } from '../enum/entity.enum';
import {
  INSUFFICIENT_BALANCE,
  INVALID_TRX_TYPE,
  WALLET_NOT_FOUND,
} from '../constant/constants';

@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private dataSource: DataSource,
  ) {}

  async createTransaction(transaction: ITransaction) {
    const { walletId, type, amount, idempotencyKey } = transaction;
    const createTransaction = await this.dataSource.transaction(
      async (manager) => {
        //get wallet
        const getWallet = await manager.findOneBy(Wallet, {
          id: walletId,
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

    return createTransaction;
  }
}
