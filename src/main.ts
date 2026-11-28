import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';
import { AppModule } from './app.module';

@Catch()
class ApiErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    let statusCode = 500;
    let message = 'An unexpected error occurred.';
    let errors: string[] = [];
    if (error instanceof HttpException) {
      statusCode = error.getStatus();
      const payload = error.getResponse();
      const detail = typeof payload === 'string' ? payload : (payload as { message?: string | string[] }).message;
      message = Array.isArray(detail) ? 'Request validation failed.' : detail ?? error.message;
      errors = Array.isArray(detail) ? detail : [message];
    } else if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code === 'ER_DUP_ENTRY') {
        statusCode = 409;
        message = 'A record with that unique value already exists.';
      } else if (code === 'ER_ROW_IS_REFERENCED_2') {
        statusCode = 409;
        message = 'Other records still reference this record.';
      } else if (code === 'ER_NO_REFERENCED_ROW_2') {
        statusCode = 400;
        message = 'A referenced record does not exist.';
      }
      if (statusCode !== 500) errors = [message];
    }
    if (statusCode === 500) Logger.error(error instanceof Error ? error.name : 'Unknown error', 'Api');
    response.status(statusCode).json({ success: false, statusCode, message, errors, timestamp: new Date().toISOString() });
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new ApiErrorFilter());
  await app.listen(Number(process.env.PORT ?? 3000), process.env.APP_HOST ?? '127.0.0.1');
}
bootstrap().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });

