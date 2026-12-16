import "server-only";
import {sendNotificationEmails} from "@/lib/notification-email";
import {sendNotificationPush} from "@/lib/notification-push";

// Delivers saved in-app notifications by phone push and by email (email respects each member's preference).
export async function deliverNotifications(ids: string[], title: string) {
  if (!ids.length) return;
  await Promise.allSettled([sendNotificationPush(ids), sendNotificationEmails(ids, title)]);
}
