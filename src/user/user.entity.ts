import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  EMAIL_REQUIRED,
  FIRST_NAME_REQUIRED,
  INVALID_EMAIL,
  INVALID_ROLE,
  LAST_NAME_REQUIRED,
  PASSWORD_REQUIRED,
  UNIQUE_EMAIL_INDEX,
} from '../constant/constants';
import { IsEmail, IsEnum, IsNotEmpty } from 'class-validator';
import { Exclude } from 'class-transformer';
import { Role } from '../enum/entity.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsNotEmpty({ message: FIRST_NAME_REQUIRED })
  firstName: string;

  @Column()
  @IsNotEmpty({ message: LAST_NAME_REQUIRED })
  lastName: string;

  @Column()
  @Index(UNIQUE_EMAIL_INDEX, { unique: true })
  @IsEmail({}, { message: INVALID_EMAIL }) // Validates format
  @IsNotEmpty({ message: EMAIL_REQUIRED })
  email: string;

  @Column()
  @Exclude()
  @IsNotEmpty({ message: PASSWORD_REQUIRED })
  password: string;

  @Column({
    type: 'enum',
    enum: Role,
    nullable: false,
    default: Role.User,
  })
  @IsEnum(Role, { message: INVALID_ROLE })
  role: Role;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  constructor(partial: Partial<User>) {
    Object.assign(this, partial);
  }
}
