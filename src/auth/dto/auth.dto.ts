import { IsNotEmpty, IsEmail, IsStrongPassword } from 'class-validator';
import {
  EMAIL_REQUIRED,
  FIRST_NAME_REQUIRED,
  INVALID_EMAIL,
  LAST_NAME_REQUIRED,
  PASSWORD_MATCH,
  PASSWORD_REQUIRED,
  STRONG_PASSWORD,
} from '../../constant/constants';
import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Match } from '../../decorator/match.decorator';

@ApiSchema({ name: 'RegisterRequest' })
export class SignupDto {
  @ApiProperty()
  @IsNotEmpty({
    message: FIRST_NAME_REQUIRED,
  })
  firstName: string;

  @ApiProperty()
  @IsNotEmpty({ message: LAST_NAME_REQUIRED })
  lastName: string;

  @ApiProperty()
  @IsNotEmpty({ message: EMAIL_REQUIRED })
  @IsEmail({}, { message: INVALID_EMAIL })
  email: string;

  @ApiProperty()
  @IsNotEmpty({ message: PASSWORD_REQUIRED })
  @IsStrongPassword(
    {
      minLength: 8,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    },
    { message: STRONG_PASSWORD },
  )
  password: string;

  @ApiProperty()
  @Match('password', { message: PASSWORD_MATCH })
  confirmPassword: string;
}

@ApiSchema({ name: 'LoginRequest' })
export class SigninDto {
  @ApiProperty()
  @IsNotEmpty({ message: EMAIL_REQUIRED })
  @IsEmail({}, { message: INVALID_EMAIL })
  email: string;

  @ApiProperty()
  @IsNotEmpty({ message: PASSWORD_REQUIRED })
  password: string;
}
