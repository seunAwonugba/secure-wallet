import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { TransactionDto } from './dto/transaction.dto';
import { StatusCodes } from 'http-status-codes';
import { Public } from '../decorator/public.decorator';
import { Roles } from '../decorator/roles.decorator';
import { Role } from '../enum/entity.enum';
import { Paginate, PaginateQuery } from 'nestjs-paginate';
import { Request } from 'express';
import { IToken } from '../interfaces/auth.interface';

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
  @Get('admin')
  async getTransactionsAdmin(@Paginate() query: PaginateQuery) {
    const getTransaction = await this.transactionService.getTransactions(query);

    return {
      success: true,
      data: getTransaction,
      statusCode: StatusCodes.OK,
    };
  }

  @Roles(Role.User)
  @Get()
  async getTransactions(@Paginate() query: PaginateQuery, @Req() req: Request) {
    const user = req.user as IToken;
    const getTransaction = await this.transactionService.getTransactions(
      query,
      user,
    );

    return {
      success: true,
      data: getTransaction,
      statusCode: StatusCodes.OK,
    };
  }

  @Roles(Role.User)
  @Get(':id')
  async getTransaction(@Param('id') id: string) {
    const getTransaction = await this.transactionService.getTransaction(id);

    return {
      success: true,
      data: getTransaction,
      statusCode: StatusCodes.OK,
    };
  }

  @Roles(Role.Admin)
  @Get(':id/admin')
  async getTransactionAdmin(@Param('id') id: string) {
    const getTransaction = await this.transactionService.getTransaction(id);

    return {
      success: true,
      data: getTransaction,
      statusCode: StatusCodes.OK,
    };
  }
}
