// utils/scheduleDutyNotification.js
import { Client } from '@upstash/qstash';

const qstash = new Client({ token: process.env.QSTASH_TOKEN });

/**
 * @param {string} userId - MongoDB Employee _id
 * @param {Date} dutyDateTime - Exact JS Date object for DUTY IN or DUTY OUT
 * @param {'DUTY_IN' | 'DUTY_OUT'} type
 */
export async function scheduleDutyNotification(userId, dutyDateTime, type) {
  const unixTimestampInSeconds = Math.floor(dutyDateTime.getTime() / 1000);

  // Skip if the duty time is already in the past
  if (unixTimestampInSeconds <= Math.floor(Date.now() / 1000)) return null;

  const response = await qstash.publishJSON({
    url: `https://s-ms.vercel.app/api/notifications/trigger-duty`,
    body: {
      userId,
      type,
      scheduledFor: dutyDateTime.toISOString(),
    },
    notBefore: unixTimestampInSeconds, // QStash holds this until the exact second
  });

  // Save response.messageId in MongoDB if you want to cancel/reschedule later
  return response.messageId;
}