import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { TransactionDto } from './dto/transaction.dto';
import { StatusCodes } from 'http-status-codes';
import { Public } from '../decorator/public.decorator';
import { Roles } from '../decorator/roles.decorator';
import { Role } from '../enum/entity.enum';
import { Paginate, PaginateQuery } from 'nestjs-paginate';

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

  @Roles(Role.Admin)
  @Get()
  async getTransactions(@Paginate() query: PaginateQuery) {
    const getTransaction = await this.transactionService.getTransactions(query);

    return {
      success: true,
      data: getTransaction,
      statusCode: StatusCodes.OK,
    };
  }

  @Get(':id')
  async getTransaction(@Param('id') id: string) {
    const getTransaction = await this.transactionService.getTransaction(id);

    return {
      success: true,
      data: getTransaction,
      statusCode: StatusCodes.OK,
    };
  }
}
