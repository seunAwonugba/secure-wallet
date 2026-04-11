import { IsNotEmpty, IsEmail, IsStrongPassword } from 'class-validator';
import {
  EMAIL_REQUIRED,
  FIRST_NAME_REQUIRED,
  INVALID_EMAIL,
  LAST_NAME_REQUIRED,
  PASSWORD_MATCH,
  PASSWORD_REQUIRED,
  REFRESH_TOKEN_REQUIRED,
  STRONG_PASSWORD,
  USER_ID_REQUIRED,
} from '../../constant/constants';
import { ApiProperty } from '@nestjs/swagger';
import { Match } from '../../decorator/match.decorator';

export class SignupDto {
  @IsNotEmpty({
    message: FIRST_NAME_REQUIRED,
  })
  @ApiProperty()
  firstName: string;

  @ApiProperty()
  @IsNotEmpty({ message: LAST_NAME_REQUIRED })
  lastName: string;

  @ApiProperty()
  @IsNotEmpty({ message: EMAIL_REQUIRED })
  @IsEmail({}, { message: INVALID_EMAIL })
  @ApiProperty()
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

export class SigninDto {
  @ApiProperty()
  @IsNotEmpty({ message: EMAIL_REQUIRED })
  @IsEmail({}, { message: INVALID_EMAIL })
  @ApiProperty()
  email: string;

  @ApiProperty()
  @IsNotEmpty({ message: PASSWORD_REQUIRED })
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsNotEmpty({ message: USER_ID_REQUIRED })
  @ApiProperty()
  userId: string;

  @ApiProperty()
  @IsNotEmpty({ message: REFRESH_TOKEN_REQUIRED })
  refreshToken: string;
}
