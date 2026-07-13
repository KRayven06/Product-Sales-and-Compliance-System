export enum NotificationEvent {
  CASE_CREATED = 'CASE_CREATED',
  CASE_ASSIGNED = 'CASE_ASSIGNED',
  CASE_STATUS_CHANGED = 'CASE_STATUS_CHANGED',
  CASE_RESOLVED = 'CASE_RESOLVED',
  CASE_REOPENED = 'CASE_REOPENED',
  DUE_DATE_APPROACHING = 'DUE_DATE_APPROACHING'
}

interface NotificationPayload {
  caseId: number;
  event: NotificationEvent;
  details: any;
  targetUserId?: number;
}

export class NotificationService {
  /**
   * Dispatches a notification to the relevant parties.
   * Currently, this is a stub that logs to the console.
   * Future implementation can easily wire this to SendGrid, Slack, MS Teams, etc.
   */
  static async notify(payload: NotificationPayload): Promise<void> {
    console.log(`\n[NOTIFICATION SERVICE] 🔔 Event: ${payload.event}`);
    console.log(`[NOTIFICATION SERVICE] Case ID: ${payload.caseId}`);
    if (payload.targetUserId) {
      console.log(`[NOTIFICATION SERVICE] Target User: ${payload.targetUserId}`);
    }
    console.log(`[NOTIFICATION SERVICE] Details:`, JSON.stringify(payload.details, null, 2));
    console.log(`[NOTIFICATION SERVICE] --------------------------------------------------\n`);
    
    // Future:
    // if (payload.event === NotificationEvent.CASE_CREATED) { await SlackWebhook.send(...) }
  }
}
