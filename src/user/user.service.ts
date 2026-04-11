import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { IUser } from '../interfaces/user.interface';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async createUser(user: IUser) {
    const createUser = this.usersRepository.create(user);
    const saveUser = await this.usersRepository.save(createUser);
    return saveUser;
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
