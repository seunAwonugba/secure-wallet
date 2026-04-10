import { Body, Controller, Post } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { SignUpDto } from './dto/auth.dto';
import { User } from '../user/user.entity';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';

@Controller('auth')
export class AuthController {
  constructor(private userService: UserService) {}

  @Post('register')
  async signup(@Body() signUpDto: SignUpDto) {
    const signup = await this.userService.createUser(signUpDto);
    return {
      success: true,
      data: new User({
        ...signup,
      }),
      message: ReasonPhrases.CREATED,
      statusCode: StatusCodes.CREATED,
    };
  }
}
