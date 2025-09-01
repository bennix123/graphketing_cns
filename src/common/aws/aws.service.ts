import { Injectable, Inject, Logger } from '@nestjs/common';
import { 
  SNSClient, 
  PublishCommand, 
  PublishCommandInput,
  PublishCommandOutput 
} from '@aws-sdk/client-sns';
import { 
  SQSClient, 
  SendMessageCommand, 
  SendMessageCommandInput,
  SendMessageCommandOutput,
  ReceiveMessageCommand,
  ReceiveMessageCommandInput,
  ReceiveMessageCommandOutput,
  DeleteMessageCommand,
  DeleteMessageCommandInput,
  DeleteMessageCommandOutput
} from '@aws-sdk/client-sqs';

@Injectable()
export class AwsService {
  private readonly logger = new Logger(AwsService.name);

  constructor(
    @Inject('SNS_CLIENT') private readonly snsClient: SNSClient,
    @Inject('SQS_CLIENT') private readonly sqsClient: SQSClient,
  ) {}

  /**
   * Publishes a message to an SNS topic.
   * @param topicArn - The ARN of the SNS topic to publish to.
   * @param message - The message payload (will be stringified if not a string).
   * @param messageAttributes - Optional message attributes for filtering.
   * @returns The MessageId from SNS.
   */
  async publishToSns(
    topicArn: string, 
    message: any, 
    messageAttributes?: PublishCommandInput['MessageAttributes']
  ): Promise<string> {
    try {
      const params: PublishCommandInput = {
        TopicArn: topicArn,
        Message: typeof message === 'string' ? message : JSON.stringify(message),
        MessageAttributes: messageAttributes,
      };

      const command = new PublishCommand(params);
      const result: PublishCommandOutput = await this.snsClient.send(command);

      this.logger.debug(`Message published to SNS: ${result.MessageId}`);
      if (!result.MessageId) {
        throw new Error('SNS publish failed: MessageId is undefined');
      }
      return result.MessageId;
    } catch (error) {
      this.logger.error(`Failed to publish message to SNS: ${error.message}`, error.stack);
      throw new Error(`SNS publish failed: ${error.message}`);
    }
  }

  /**
   * Sends a message to an SQS queue.
   * @param queueUrl - The URL of the SQS queue.
   * @param messageBody - The message body (will be stringified if not a string).
   * @param messageAttributes - Optional message attributes.
   * @param delaySeconds - Optional delay for message processing (0-900 seconds).
   * @returns The MessageId from SQS.
   */
  async sendMessageToSqs(
    queueUrl: string,
    messageBody: any,
    messageAttributes?: SendMessageCommandInput['MessageAttributes'],
    delaySeconds?: number
  ): Promise<string> {
    try {
      const params: SendMessageCommandInput = {
        QueueUrl: queueUrl,
        MessageBody: typeof messageBody === 'string' ? messageBody : JSON.stringify(messageBody),
        MessageAttributes: messageAttributes,
        DelaySeconds: delaySeconds,
      };

      const command = new SendMessageCommand(params);
      const result: SendMessageCommandOutput = await this.sqsClient.send(command);

      this.logger.debug(`Message sent to SQS: ${result.MessageId}`);
      if (!result.MessageId) {
        throw new Error('SQS send failed: MessageId is undefined');
      }
      return result.MessageId;
    } catch (error) {
      this.logger.error(`Failed to send message to SQS: ${error.message}`, error.stack);
      throw new Error(`SQS send failed: ${error.message}`);
    }
  }

  /**
   * Receives messages from an SQS queue.
   * @param queueUrl - The URL of the SQS queue.
   * @param maxNumberOfMessages - Max number of messages to receive (1-10).
   * @param visibilityTimeout - The visibility timeout for the received messages.
   * @param waitTimeSeconds - The duration for long polling (0-20 seconds).
   * @returns An array of messages or an empty array if none are available.
   */
  async receiveMessagesFromSqs(
    queueUrl: string,
    maxNumberOfMessages: number = 1,
    visibilityTimeout: number = 30,
    waitTimeSeconds: number = 20
  ): Promise<ReceiveMessageCommandOutput['Messages']> {
    try {
      const params: ReceiveMessageCommandInput = {
        QueueUrl: queueUrl,
        MaxNumberOfMessages: maxNumberOfMessages,
        VisibilityTimeout: visibilityTimeout,
        WaitTimeSeconds: waitTimeSeconds,
        MessageAttributeNames: ['All'], // Receive all message attributes
        AttributeNames: ['All'], // Receive all system attributes
      };

      const command = new ReceiveMessageCommand(params);
      const result: ReceiveMessageCommandOutput = await this.sqsClient.send(command);

      this.logger.debug(`Received ${result.Messages?.length || 0} messages from SQS`);
      return result.Messages || [];
    } catch (error) {
      this.logger.error(`Failed to receive messages from SQS: ${error.message}`, error.stack);
      throw new Error(`SQS receive failed: ${error.message}`);
    }
  }

  /**
   * Deletes a message from an SQS queue.
   * @param queueUrl - The URL of the SQS queue.
   * @param receiptHandle - The receipt handle of the message to delete.
   */
  async deleteMessageFromSqs(
    queueUrl: string,
    receiptHandle: string
  ): Promise<void> {
    try {
      const params: DeleteMessageCommandInput = {
        QueueUrl: queueUrl,
        ReceiptHandle: receiptHandle,
      };

      const command = new DeleteMessageCommand(params);
      const result: DeleteMessageCommandOutput = await this.sqsClient.send(command);

      this.logger.debug(`Message deleted from SQS: ${receiptHandle}`);
    } catch (error) {
      this.logger.error(`Failed to delete message from SQS: ${error.message}`, error.stack);
      throw new Error(`SQS delete failed: ${error.message}`);
    }
  }

  /**
   * Helper method to construct SNS message attributes for filtering.
   * @param attributes - Key-value pairs of attributes.
   * @returns Formatted message attributes for SNS.
   */
  createSnsMessageAttributes(attributes: Record<string, string>): PublishCommandInput['MessageAttributes'] {
    const messageAttributes: PublishCommandInput['MessageAttributes'] = {};

    for (const [key, value] of Object.entries(attributes)) {
      messageAttributes[key] = {
        DataType: 'String',
        StringValue: value,
      };
    }

    return messageAttributes;
  }

  /**
   * Helper method to construct SQS message attributes.
   * @param attributes - Key-value pairs of attributes.
   * @returns Formatted message attributes for SQS.
   */
  createSqsMessageAttributes(attributes: Record<string, string>): SendMessageCommandInput['MessageAttributes'] {
    const messageAttributes: SendMessageCommandInput['MessageAttributes'] = {};

    for (const [key, value] of Object.entries(attributes)) {
      messageAttributes[key] = {
        DataType: 'String',
        StringValue: value,
      };
    }

    return messageAttributes;
  }
}