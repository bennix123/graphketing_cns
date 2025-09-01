// src/common/aws/aws.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SNSClient } from '@aws-sdk/client-sns';
import { SQSClient } from '@aws-sdk/client-sqs';
import { AwsService } from './aws.service';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'SNS_CLIENT',
      useFactory: (configService: ConfigService) => {
        const accessKeyId = configService.get<string>('AWS_ACCESS_KEY_ID');
        const secretAccessKey = configService.get<string>('AWS_SECRET_ACCESS_KEY');
        const region = configService.get<string>('AWS_REGION');
        if (!accessKeyId || !secretAccessKey || !region) {
          throw new Error('Missing AWS credentials or region configuration');
        }
        return new SNSClient({
          region,
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
        });
      },
      inject: [ConfigService],
    },
    {
      provide: 'SQS_CLIENT',
      useFactory: (configService: ConfigService) => {
        const accessKeyId = configService.get<string>('AWS_ACCESS_KEY_ID');
        const secretAccessKey = configService.get<string>('AWS_SECRET_ACCESS_KEY');
        const region = configService.get<string>('AWS_REGION');
        if (!accessKeyId || !secretAccessKey || !region) {
          throw new Error('Missing AWS credentials or region configuration');
        }
        return new SQSClient({
          region,
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
        });
      },
      inject: [ConfigService],
    },
    AwsService,
  ],
  exports: ['SNS_CLIENT', 'SQS_CLIENT', AwsService],
})
export class AwsModule {}