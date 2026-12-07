import { db, delay } from '@/shared/api/mock/server';

export const notificationApi = {
  getNotifications: () => delay(db.notifications),
};
