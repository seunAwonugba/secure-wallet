import { ExceptionFilter, Catch, ArgumentsHost } from '@nestjs/common';
import { Response } from 'express';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import { QueryFailedError } from 'typeorm';
import {
  EMAIL_EXIST,
  TRX_COMPLETED,
  UNIQUE_EMAIL_INDEX,
  UNIQUE_IDEMPOTENCY_INDEX,
  UNIQUE_WALLET_INDEX,
  WALLET_EXIST,
} from '../constant/constants';
import { IQueryFailedErrorWithCode } from '../interfaces/query.failed.interface';

@Catch(QueryFailedError)
export class UniqueConstraintFilter implements ExceptionFilter {
  catch(exception: IQueryFailedErrorWithCode, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    // const request = ctx.getRequest<Request>();
    const message = exception.message;

    if (exception.code == 'ER_DUP_ENTRY') {
      if (message.includes(UNIQUE_EMAIL_INDEX)) {
        return response.status(StatusCodes.CONFLICT).json({
          success: false,
          statusCode: StatusCodes.CONFLICT,
          message: EMAIL_EXIST,
        });
      }
      if (message.includes(UNIQUE_WALLET_INDEX)) {
        return response.status(StatusCodes.CONFLICT).json({
          success: false,
          statusCode: StatusCodes.CONFLICT,
          message: WALLET_EXIST,
        });
      }
      if (message.includes(UNIQUE_IDEMPOTENCY_INDEX)) {
        return response.status(StatusCodes.CONFLICT).json({
          success: false,
          statusCode: StatusCodes.CONFLICT,
          message: TRX_COMPLETED,
        });
      }
    }

    return response.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      error: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
}
