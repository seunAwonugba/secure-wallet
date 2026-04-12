import { Body, Controller, Post } from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { TransactionDto } from './dto/transaction.dto';
import { StatusCodes } from 'http-status-codes';
import { Public } from '../decorator/public.decorator';

@Controller('transactions')
export class TransactionController {
  constructor(private transactionService: TransactionService) {}

  @Public()
  @Post()
  async createTransaction(@Body() transactionDto: TransactionDto) {
    const createTransaction =
      await this.transactionService.createTransaction(transactionDto);

    return {
      success: true,
      data: createTransaction,
      statusCode: StatusCodes.CREATED,
    };
  }
}
