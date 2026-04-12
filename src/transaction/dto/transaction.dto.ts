import { IsEnum, IsNotEmpty, IsPositive } from 'class-validator';
import {
  AMOUNT_POSITIVE,
  AMOUNT_REQUIRED,
  IDEMPOTENCY_KEY_REQUIRED,
  INVALID_TRX_TYPE,
  TRX_TYPE_REQUIRED,
  WALLET_ID_REQUIRED,
} from '../../constant/constants';
import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { TrxType } from '../../enum/entity.enum';

@ApiSchema({ name: 'TransactionProcessingRequest' })
export class TransactionDto {
  @ApiProperty()
  @IsNotEmpty({ message: WALLET_ID_REQUIRED })
  walletId: string;

  @ApiProperty({ enum: [TrxType.Credit, TrxType.Debit] })
  @IsEnum(TrxType, { message: INVALID_TRX_TYPE })
  @IsNotEmpty({ message: TRX_TYPE_REQUIRED })
  type: TrxType;

  @ApiProperty()
  @IsNotEmpty({ message: AMOUNT_REQUIRED })
  @IsPositive({ message: AMOUNT_POSITIVE })
  amount: string;

  @ApiProperty()
  @IsNotEmpty({ message: IDEMPOTENCY_KEY_REQUIRED })
  idempotencyKey: string;
}
