import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Create a custom throttler guard that explicitly ignores the IS_PUBLIC_KEY metadata:
@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  canActivate(context: ExecutionContext): Promise<boolean> {
    return super.canActivate(context);
  }
}
