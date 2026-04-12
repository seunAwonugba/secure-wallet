import { DataSource } from 'typeorm';
import { Seeder } from 'typeorm-extension';
import { User } from '../../user/user.entity';
import * as bcrypt from 'bcrypt';
import { config } from 'dotenv';
import { Role } from '../../enum/entity.enum';
config();
export default class AdminSeeder implements Seeder {
  public async run(dataSource: DataSource): Promise<void> {
    const userRepository = dataSource.getRepository(User);

    const adminExists = await userRepository.findOne({
      where: { email: process.env.ADMIN_EMAIL },
    });

    if (adminExists) return;

    const hashedPassword = await bcrypt.hash(
      String(process.env.ADMIN_PASSWORD),
      Number(process.env.SALT),
    );

    const admin = userRepository.create({
      firstName: 'Admin',
      lastName: 'User',
      email: process.env.ADMIN_EMAIL,
      password: hashedPassword,
      role: Role.Admin,
    });

    await userRepository.save(admin);

    console.log('✅ Admin seeded');
  }
}
