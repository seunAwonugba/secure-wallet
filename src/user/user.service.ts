import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from './user.entity';
import { IUser } from '../interfaces/user.interface';
import { Wallet } from '../wallet/wallet.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private dataSource: DataSource,
  ) {}

  async createUser(user: IUser) {
    const createUser = await this.dataSource.transaction(async (manager) => {
      const createUser = await manager.save(User, user);

      //ensures every user has a wallet
      await manager.save(Wallet, {
        userId: createUser.id,
      });

      return createUser;
    });

    return createUser;
  }

  async getUserByEmail(email: string) {
    const user = await this.usersRepository.findOne({
      where: {
        email,
      },
    });

    return user;
  }

  async getUser(id: string) {
    const user = await this.usersRepository.findOne({
      where: {
        id,
      },
    });

    return user;
  }
}
