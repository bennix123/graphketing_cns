// src/modules/notifications/controllers/notifications.controller.ts
import { Controller, Post, Body, HttpException, HttpStatus } from '@nestjs/common';
import { NotificationsService } from '../services/notifications.service';
import * as notificationInterface from '../../../common/interfaces/notification.interface';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('send')
  async sendNotification(@Body() notification: notificationInterface.NotificationPayload) {
    try {
      const messageId = await this.notificationsService.sendNotification(notification);
      return { 
        success: true, 
        messageId,
        message: 'Notification queued successfully' 
      };
    } catch (error) {
      throw new HttpException(
        `Failed to queue notification: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('configure')
  async configureNotification(
    @Body() config: { projectId: string; type: string; config: any }
  ) {
    try {
      await this.notificationsService.registerNotificationType(
        config.projectId,
        config.type,
        config.config
      );
      return { success: true, message: 'Notification type configured successfully' };
    } catch (error) {
      throw new HttpException(
        `Failed to configure notification: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}