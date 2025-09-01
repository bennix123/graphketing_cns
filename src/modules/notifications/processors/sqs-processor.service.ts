// src/modules/notifications/processors/sqs-processor.service.ts
import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { SQSClient, ReceiveMessageCommand, DeleteMessageCommand } from '@aws-sdk/client-sqs';
import { EmailProcessor } from './email.processor';
import { PushProcessor } from './push.processor';

@Injectable()
export class SqsProcessorService implements OnModuleInit {
  private readonly queueUrl = process.env.AWS_SQS_QUEUE_URL;

  constructor(
    @Inject('SQS_CLIENT') private readonly sqsClient: SQSClient,
    private readonly emailProcessor: EmailProcessor,
    private readonly pushProcessor: PushProcessor,
  ) {}

  onModuleInit() {
    this.startPolling();
  }

  private async startPolling() {
    while (true) {
      try {
        const command = new ReceiveMessageCommand({
          QueueUrl: this.queueUrl,
          MaxNumberOfMessages: 10,
          WaitTimeSeconds: 20,
        });

        const response = await this.sqsClient.send(command);
        
        if (response.Messages && response.Messages.length > 0) {
          for (const message of response.Messages) {
            await this.processMessage(message);
            if (message.ReceiptHandle) {
              await this.deleteMessage(message.ReceiptHandle);
            } else {
              console.warn('Message missing ReceiptHandle, cannot delete:', message);
            }
          }
        }
      } catch (error) {
        console.error('Error polling SQS:', error);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait before retrying
      }
    }
  }

  private async processMessage(message: any) {
    try {
      const notification = JSON.parse(message.Body);
      
      // Route to appropriate processor based on notification type
      switch (notification.type) {
        case 'email':
          await this.emailProcessor.send(notification);
          break;
        case 'push':
          await this.pushProcessor.send(notification);
          break;
        default:
          console.warn(`Unknown notification type: ${notification.type}`);
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  }

  private async deleteMessage(receiptHandle: string) {
    try {
      const command = new DeleteMessageCommand({
        QueueUrl: this.queueUrl,
        ReceiptHandle: receiptHandle,
      });
      await this.sqsClient.send(command);
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  }
}