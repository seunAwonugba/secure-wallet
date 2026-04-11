import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserService } from '../user/user.service';
import { ISignin, IToken } from '../interfaces/auth.interface';
import { INCORRECT_CREDENTIALS } from '../constant/constants';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async signin(signIn: ISignin) {
    const { email, password } = signIn;
    const getUser = await this.userService.getUserByEmail(email);

    if (!getUser) {
      throw new UnauthorizedException(INCORRECT_CREDENTIALS);
    }

    const isMatch = await bcrypt.compare(password, getUser.password);

    if (!isMatch) {
      throw new UnauthorizedException(INCORRECT_CREDENTIALS);
    }

    const tokenPayload = {
      id: getUser.id,
      email: getUser.email,
      role: getUser.role,
    };

    const tokens = await this.generateTokens(tokenPayload);

    return {
      getUser,
      tokens,
    };
  }

  async refreshToken(payload: IToken) {
    const { id } = payload;
    const getUser = await this.userService.getUser(id);

    if (!getUser) {
      throw new ForbiddenException();
    }

    const tokenPayload = {
      id: getUser.id,
      email: getUser.email,
      role: getUser.role,
    };

    const tokens = await this.generateTokens(tokenPayload);

    return {
      getUser,
      tokens,
    };
  }

  async generateTokens(tokenPayload: IToken) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(tokenPayload, {
        secret: this.configService.get<string>('jwt.accessTokenKey'),
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(tokenPayload, {
        secret: this.configService.get<string>('jwt.refreshTokenKey'),
        expiresIn: '7d',
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
