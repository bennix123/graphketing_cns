// src/modules/notifications/notifications.module.ts
import { Module } from '@nestjs/common';
import { NotificationsService } from './services/notifications.service';
import { NotificationsController } from './controllers/notifications.controller';
import { AwsModule } from '../../common/aws/aws.module';
import { EmailProcessor } from './processors/email.processor';
import { PushProcessor } from './processors/push.processor';
import { SqsProcessorService } from './processors/sqs-processor.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [AwsModule, ConfigModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    EmailProcessor,
    PushProcessor,
    SqsProcessorService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}