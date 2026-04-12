import { Injectable } from '@nestjs/common';
import { Wallet } from './wallet.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private walletRepository: Repository<Wallet>,
  ) {}

  async getWallet(id: string) {
    const getWallet = await this.walletRepository.findOne({
      where: {
        id,
      },
    });

    return getWallet;
  }

  async getWallets() {
    const getWallet = await this.walletRepository.find({});

    return getWallet;
  }

  async getWalletByUserId(userId: string) {
    const getWallet = await this.walletRepository.findOne({
      where: {
        userId,
      },
    });

    return getWallet;
  }
}
