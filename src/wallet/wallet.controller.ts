import { Controller, Get, Req } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { StatusCodes } from 'http-status-codes';
import { Request } from 'express';
import { IToken } from '../interfaces/auth.interface';
import { Roles } from '../decorator/roles.decorator';
import { Role } from '../enum/entity.enum';
import { SkipThrottle } from '@nestjs/throttler';

@SkipThrottle()
@Controller('wallet')
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Get()
  @Roles(Role.User)
  async getWalletByUserId(@Req() req: Request) {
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
}
