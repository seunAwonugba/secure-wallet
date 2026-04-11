import { Controller, Get, Param } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { UserService } from './user.service';
import { StatusCodes } from 'http-status-codes';

@SkipThrottle()
@Controller('user')
export class UserController {
  constructor(private userService: UserService) {}
  @Get(':id')
  async getUser(@Param('id') id: string) {
    const user = await this.userService.getUser(id);

    return {
      success: true,
      data: user,
      statusCode: StatusCodes.OK,
    };
  }
}
