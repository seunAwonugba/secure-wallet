import { Body, Controller, Post } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { SigninDto, SignupDto } from './dto/auth.dto';
import { User } from '../user/user.entity';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private userService: UserService,
    private authService: AuthService,
  ) {}

  @Post('register')
  async signup(@Body() signupDto: SignupDto) {
    const signup = await this.userService.createUser(signupDto);
    return {
      success: true,
      data: new User({
        ...signup,
      }),
      message: ReasonPhrases.CREATED,
      statusCode: StatusCodes.CREATED,
    };
  }

  @Post('login')
  async login(@Body() signinDto: SigninDto) {
    const signin = await this.authService.signin(signinDto);
    return {
      success: true,
      data: new User({
        ...signin.getUser,
      }),
      message: ReasonPhrases.OK,
      statusCode: StatusCodes.OK,
      ...signin.tokens,
    };
  }
}
