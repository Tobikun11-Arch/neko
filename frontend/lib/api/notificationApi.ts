import {httpClient} from './httpClient';

/** The signed-in account's bell (backend: /api/notifications) */

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  /** Dashboard tab to open (?tab=...), null = overview */
  tab: string | null;
  /** Row to highlight on that tab */
  targetId: string | null;
  read: boolean;
  createdAt: string;
};

export async function listNotifications() {
  return (await httpClient.get<{items: NotificationItem[]; unread: number}>('/notifications')).data;
}

/** ids omitted = mark all read */
export async function markNotificationsRead(ids?: string[]) {
  await httpClient.post('/notifications/read', ids ? {ids} : {});
}
