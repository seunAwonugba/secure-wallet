import { TrxType } from '../enum/entity.enum';

export interface ITransaction {
  walletId: string;
  type: TrxType;
  amount: string;
  idempotencyKey: string;
}
