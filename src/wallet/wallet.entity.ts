import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UNIQUE_WALLET_INDEX, USER_ID_REQUIRED } from '../constant/constants';
import { IsNotEmpty } from 'class-validator';
import { User } from '../user/user.entity';
import { Transaction } from '../transaction/transaction.entity';

@Entity('wallets')
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index(UNIQUE_WALLET_INDEX, { unique: true })
  @IsNotEmpty({ message: USER_ID_REQUIRED })
  userId: string;

  @OneToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => Transaction, (transaction) => transaction.wallet)
  transactions: Transaction[];

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    default: 0,
  })
  balance: string; //In TypeORM, decimal should be string, not number, to avoid floating point errors.

  @Column({ default: 'ngn' })
  currency: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
