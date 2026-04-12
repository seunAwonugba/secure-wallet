import { Controller, Get, Param, Req } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { StatusCodes } from 'http-status-codes';
import express from 'express';
import { IToken } from '../interfaces/auth.interface';
import { Roles } from '../decorator/roles.decorator';
import { Role } from '../enum/entity.enum';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../decorator/public.decorator';

@SkipThrottle()
@Controller('wallet')
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Get()
  @Roles(Role.User)
  async getWalletByUserId(@Req() req: express.Request) {
    const user = req.user as IToken;
    const wallet = await this.walletService.getWalletByUserId(user.id);

    return {
      success: true,
      data: wallet,
      statusCode: StatusCodes.OK,
    };
  }

  @Get('admin')
  @Roles(Role.Admin)
  async getWallets() {
    const wallets = await this.walletService.getWallets();

    return {
      success: true,
      data: wallets,
      statusCode: StatusCodes.OK,
    };
  }

  @Public()
  @Get(':id')
  async getWallet(@Param('id') id: string) {
    const wallets = await this.walletService.getWallet(id);

    return {
      success: true,
      data: wallets,
      statusCode: StatusCodes.OK,
    };
  }
}
