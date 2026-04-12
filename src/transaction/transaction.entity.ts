import {
  Column,
  CreateDateColumn,
  Entity,
  Generated,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  IDEMPOTENCY_KEY_REQUIRED,
  INVALID_TRX_STATUS,
  INVALID_TRX_TYPE,
  TRX_TYPE_REQUIRED,
  UNIQUE_IDEMPOTENCY_INDEX,
  UNIQUE_TRX_INDEX,
  WALLET_ID_REQUIRED,
} from '../constant/constants';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { Status, TrxType } from '../enum/entity.enum';
import { Wallet } from '../wallet/wallet.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index(UNIQUE_TRX_INDEX, { unique: true })
  @Generated('uuid')
  reference: string;

  @Column()
  @IsNotEmpty({ message: WALLET_ID_REQUIRED })
  walletId: string;

  @ManyToOne(() => Wallet, (wallet) => wallet.transactions)
  @JoinColumn({ name: 'walletId' })
  wallet: Wallet;

  @Column({
    type: 'enum',
    enum: TrxType,
    nullable: false,
  })
  @IsEnum(TrxType, { message: INVALID_TRX_TYPE })
  @IsNotEmpty({ message: TRX_TYPE_REQUIRED })
  type: TrxType;

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    default: 0,
  })
  amount: string; //In TypeORM, decimal should be string, not number, to avoid floating point errors.

  @Column({
    type: 'enum',
    enum: Status,
    nullable: false,
    default: Status.Pending,
  })
  @IsEnum(Status, { message: INVALID_TRX_STATUS })
  status: Status;

  @Column()
  @Index(UNIQUE_IDEMPOTENCY_INDEX, { unique: true })
  @IsNotEmpty({ message: IDEMPOTENCY_KEY_REQUIRED })
  idempotencyKey: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
