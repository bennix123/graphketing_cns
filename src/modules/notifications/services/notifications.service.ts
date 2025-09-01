// src/modules/notifications/services/notifications.service.ts
import { Injectable, Inject } from '@nestjs/common';
import { SNSClient } from '@aws-sdk/client-sns';
import { PublishCommand } from '@aws-sdk/client-sns';
import { NotificationPayload } from '../../../common/interfaces/notification.interface';

@Injectable()
export class NotificationsService {
  constructor(
    @Inject('SNS_CLIENT') private readonly snsClient: SNSClient,
  ) {}

  async sendNotification(notification: NotificationPayload): Promise<string> {
    try {
      const command = new PublishCommand({
        Message: JSON.stringify(notification),
        TopicArn: process.env.AWS_SNS_TOPIC_ARN,
        MessageAttributes: {
          notificationType: {
            DataType: 'String',
            StringValue: notification.type,
          },
          projectId: {
            DataType: 'String',
            StringValue: notification.projectId,
          },
        },
      });

      const result = await this.snsClient.send(command);
      if (!result.MessageId) {
        throw new Error('SNS did not return a MessageId.');
      }
      return result.MessageId;
    } catch (error) {
      throw new Error(`Failed to publish notification: ${error.message}`);
    }
  }

  // Method to register new notification types per project
  async registerNotificationType(projectId: string, type: string, config: any) {
    // This would typically store in DB the notification configuration
    // for each project and type
    console.log(`Registering notification type ${type} for project ${projectId}`);
  }
}