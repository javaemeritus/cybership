import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { CarrierException } from '@/common/exceptions/carrier.exception';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string;
    let error: string;
    let details: any = undefined;

    if (exception instanceof CarrierException) {
      status = exception.statusCode;
      message = exception.message;
      error = exception.code;
      details = exception.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'object') {
        message = (exceptionResponse as any).message || exception.message;
        error = (exceptionResponse as any).error || 'HTTP_EXCEPTION';
      } else {
        message = exceptionResponse || exception.message;
        error = 'HTTP_EXCEPTION';
      }
    } else if (exception instanceof Error) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = exception.message || 'Internal server error';
      error = 'INTERNAL_SERVER_ERROR';
      
      if (process.env.NODE_ENV === 'development') {
        details = { stack: exception.stack };
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Unknown error occurred';
      error = 'UNKNOWN_ERROR';
    }

    this.logger.error(
      `${request.method} ${request.url} - ${status} ${error}: ${message}`,
      exception instanceof Error ? exception.stack : 'No stack trace available'
    );

    const errorResponse = {
      success: false,
      error: {
        code: error,
        message: message,
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
        ...(details && { details })
      }
    };

    response.status(status).json(errorResponse);
  }
}