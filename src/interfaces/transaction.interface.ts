import { TrxType } from '../enum/entity.enum';
import { Transaction } from '../transaction/transaction.entity';
import { Wallet } from '../wallet/wallet.entity';

export interface ITransaction {
  walletId: string;
  type: TrxType;
  amount: string;
  idempotencyKey: string;
}

export interface ICreateTransactionResult {
  transaction: Transaction;
  wallet: Wallet;
}
