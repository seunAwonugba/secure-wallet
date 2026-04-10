import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
} from 'typeorm';
import { User } from '../user/user.entity';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

@EventSubscriber()
export class UserSubscriber implements EntitySubscriberInterface<User> {
  constructor(
    dataSource: DataSource,
    private configService: ConfigService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo() {
    return User;
  }

  async beforeInsert(event: InsertEvent<User>) {
    const salt = this.configService.get<number>('salt');
    const { password, email } = event.entity;

    const hashedPassword = await bcrypt.hash(password, Number(salt));

    event.entity.password = hashedPassword;
    event.entity.email = email.toLowerCase();
  }
}
