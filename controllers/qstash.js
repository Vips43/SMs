import { getMessaging } from "firebase-admin/messaging";
import User from "../models/userModel.js";
import Attendence from "../models/attendenceModel.js";
import { startEndDate } from "../services/emp.service.js";
import { qstash, receiver } from "../server.js";

const BASE_WEBHOOK_URL = "https://s-ms.vercel.app/api/qstash/webhook";

function getISTTimestamp(timeStr, offsetMinutes = 0) {
  if (typeof timeStr !== "string") return null;
  const [hours, minutes] = timeStr.trim().split(":").map(Number);
  if (isNaN(hours) || isNaN(minutes)) return null;

  const now = new Date();
  const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const target = new Date(
    `${istDate}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00+05:30`
  );
  target.setMinutes(target.getMinutes() + offsetMinutes);

  // Only return if the time is still in the future today
  return target.getTime() > now.getTime() ? Math.floor(target.getTime() / 1000) : null;
}

async function isValidQStashRequest(req) {
  if (process.env.NODE_ENV !== "production") return true;
  const signature = req.get("Upstash-Signature");
  return signature && req.rawBody ? receiver.verify({ signature, body: req.rawBody }) : false;
}

// ==========================================
// 1. REUSABLE SCHEDULER (Call at Midnight OR when Admin edits a shift)
// ==========================================
export async function scheduleUserCheckin(user) {
  if (!user?.active || !user?.duty?.startTime) return null;

  const notBefore = getISTTimestamp(user.duty.startTime, 10); // +10 mins after startTime
  if (!notBefore) return null; // Already passed for today

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  return qstash.publishJSON({
    url: `${BASE_WEBHOOK_URL}/checkin-reminder`,
    body: { userId: String(user._id), scheduledStartTime: user.duty.startTime },
    notBefore,
    deduplicationId: `checkin-${user._id}-${today}-${user.duty.startTime.replace(":", "")}`,
  });
}

// ==========================================
// 2. MIDNIGHT CRON WEBHOOK (Runs once at 12:05 AM IST)
// ==========================================
export async function dailySyncWebhook(req, res) {
  if (!(await isValidQStashRequest(req))) return res.status(401).json({ error: "Unauthorized" });

  const users = await User.find({ active: true, "duty.startTime": { $ne: null } }).select("_id duty active");
  await Promise.allSettled(users.map((u) => scheduleUserCheckin(u)));

  return res.status(200).json({ ok: true, count: users.length });
}

// ==========================================
// 3. SHIFT REMINDER WEBHOOK (Wakes up at exact shift time)
// ==========================================
export async function checkinReminderWebhook(req, res) {
  if (!(await isValidQStashRequest(req))) return res.status(401).json({ error: "Unauthorized" });

  const { userId, scheduledStartTime } = req.body || {};
  const user = await User.findById(userId).select("+fcmTokens duty firstname active");

  // Skip if inactive or admin changed shift time after queuing
  if (!user?.active || user.duty?.startTime !== scheduledStartTime) {
    return res.status(200).json({ ok: true, skipped: true });
  }

  // Skip if already checked in today
  const { startOfDay, endOfDay } = startEndDate();
  const alreadyCheckedIn = await Attendence.exists({
    user: userId,
    createdAt: { $gte: startOfDay, $lte: endOfDay },
  });

  if (!alreadyCheckedIn && user.fcmTokens?.length) {
    const tokens = [...new Set(user.fcmTokens.map((t) => t?.token).filter(Boolean))];
    if (tokens.length) {
      await getMessaging().sendEachForMulticast({
        tokens,
        notification: {
          title: "Duty Check-in Reminder",
          body: `${user.firstname}, your duty started at ${user.duty.startTime}. Please mark your attendance.`,
        },
        data: { type: "DUTY_REMINDER", url: "/attendence" },
      });
    }
  }

  return res.status(200).json({ ok: true });
}