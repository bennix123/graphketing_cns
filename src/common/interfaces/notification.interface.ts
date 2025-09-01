
export interface NotificationPayload {
  type: string;
  recipient: string;
  data: Record<string, any>;
  templateId?: string;
  projectId: string;
}

export interface NotificationResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface NotificationProvider {
  send(notification: NotificationPayload): Promise<NotificationResult>;
}