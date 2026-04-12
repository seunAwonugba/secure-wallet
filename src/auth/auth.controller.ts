import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { SigninDto, SignupDto } from './dto/auth.dto';
import { User } from '../user/user.entity';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import { AuthService } from './auth.service';
import { Public } from '../decorator/public.decorator';
import { RefreshTokenGuard } from '../guard/refresh-token.guard';
import { Request } from 'express';
import { IToken } from '../interfaces/auth.interface';

@Controller('auth')
export class AuthController {
  constructor(
    private userService: UserService,
    private authService: AuthService,
  ) {}

  @Public()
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

  @Public()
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

  @Public()
  @UseGuards(RefreshTokenGuard)
  @Get('refresh')
  async refreshToken(@Req() req: Request) {
    const user = req.user as IToken;

    const refreshToken = await this.authService.refreshToken(user);
    return {
      success: true,
      data: new User({
        ...refreshToken.getUser,
      }),
      message: ReasonPhrases.OK,
      statusCode: StatusCodes.OK,
      ...refreshToken.tokens,
    };
  }
}
