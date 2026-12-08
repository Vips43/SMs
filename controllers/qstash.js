import { getMessaging } from "firebase-admin/messaging";
import User from "../models/userModel.js";
import Attendence from "../models/attendenceModel.js";
import { startEndDate } from "../services/emp.service.js";
import { qstash, receiver } from "../server.js";

const BASE_WEBHOOK_URL = "https://s-ms.vercel.app/api/qstash/webhook";

const DEAD_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

function getISTTimestamp(timeStr, offsetMinutes = 0) {
  if (typeof timeStr !== "string") return null;
  const [hours, minutes] = timeStr.trim().split(":").map(Number);
  if (isNaN(hours) || isNaN(minutes) || hours > 23 || minutes > 59) return null;

  const now = new Date();
  const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const target = new Date(
    `${istDate}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00+05:30`
  );
  target.setMinutes(target.getMinutes() + offsetMinutes);

  // Only schedule if the time is still ahead today
  return target.getTime() > now.getTime() ? Math.floor(target.getTime() / 1000) : null;
}

async function sendNotification(user, { title, body, data }) {
  const tokens = [
    ...new Set((user.fcmTokens || []).map((t) => t?.token).filter(Boolean)),
  ];
  if (!tokens.length) return 0;

  const response = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: { ...data, userId: String(user._id) },
  });

  const deadTokens = response.responses
    .map((item, idx) =>
      !item.success && DEAD_TOKEN_CODES.has(item.error?.code) ? tokens[idx] : null
    )
    .filter(Boolean);

  if (deadTokens.length) {
    await User.updateOne(
      { _id: user._id },
      { $pull: { fcmTokens: { token: { $in: deadTokens } } } }
    );
  }

  return response.successCount;
}

async function isValidQStashRequest(req) {
  if (process.env.NODE_ENV !== "production") return true;
  const signature = req.get("Upstash-Signature");
  return signature && typeof req.rawBody === "string"
    ? receiver.verify({ signature, body: req.rawBody })
    : false;
}

// ==========================================
// 1. SCHEDULERS (Call from your Controllers)
// ==========================================

// Call inside createDuty() / updateDuty() AND midnight dailySyncWebhook
export async function scheduleCheckinReminder(user) {
  if (!user?.active || !user?.duty?.startTime) return null;

  const notBefore = getISTTimestamp(user.duty.startTime, 0); // 0 = exact startTime (change to 10 for +10m)
  if (!notBefore) return null;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const res = await qstash.publishJSON({
    url: `${BASE_WEBHOOK_URL}/checkin-reminder`,
    body: {
      userId: String(user._id),
      scheduledStartTime: user.duty.startTime,
    },
    notBefore,
    deduplicationId: `checkin-${user._id}-${today}-${user.duty.startTime.replace(":", "")}`,
  });

  return res.messageId;
}

// Call inside your employee checkIn() controller right after saving Attendance
export async function scheduleCheckoutJobs(user) {
  if (!user?.active || !user?.duty?.endTime) return null;

  const userId = String(user._id);
  const reminderTime = getISTTimestamp(user.duty.endTime, -15);
  const autoCheckoutTime = getISTTimestamp(user.duty.endTime, 10);

  if (!reminderTime || !autoCheckoutTime) return null;

  const [reminderJob, autoCheckoutJob] = await Promise.all([
    qstash.publishJSON({
      url: `${BASE_WEBHOOK_URL}/checkout-reminder`,
      body: { userId },
      notBefore: reminderTime,
    }),
    qstash.publishJSON({
      url: `${BASE_WEBHOOK_URL}/auto-checkout`,
      body: { userId },
      notBefore: autoCheckoutTime,
    }),
  ]);

  return {
    reminderMessageId: reminderJob.messageId,
    autoCheckoutMessageId: autoCheckoutJob.messageId,
  };
}

// ==========================================
// 2. WEBHOOK HANDLERS (Triggered by QStash)
// ==========================================

// POST /api/qstash/webhook/daily-sync (Midnight Cron: 5 0 * * *)
export async function dailySyncWebhook(req, res) {
  try {
    if (!(await isValidQStashRequest(req))) {
      return res.status(401).json({ error: "Invalid QStash signature" });
    }

    const users = await User.find({
      active: true,
      "duty.startTime": { $exists: true, $ne: null, $ne: "" },
    }).select("_id duty active");

    await Promise.allSettled(users.map((u) => scheduleCheckinReminder(u)));

    return res.status(200).json({ ok: true, count: users.length });
  } catch (error) {
    console.error("Daily sync webhook error:", error);
    return res.status(500).json({ error: "Failed to run daily sync" });
  }
}

// POST /api/qstash/webhook/checkin-reminder
export async function checkinReminderWebhook(req, res) {
  try {
    if (!(await isValidQStashRequest(req))) {
      return res.status(401).json({ error: "Invalid QStash signature" });
    }

    const { userId, scheduledStartTime } = req.body || {};
    if (!userId) return res.status(400).json({ error: "userId is required" });

    const user = await User.findById(userId).select("+fcmTokens duty firstname active");
    if (!user?.active || user.duty?.startTime !== scheduledStartTime) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const { startOfDay, endOfDay } = startEndDate();
    const alreadyCheckedIn = await Attendence.exists({
      user: userId,
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    });

    if (!alreadyCheckedIn) {
      await sendNotification(user, {
        title: "Duty Check-in Reminder",
        body: `${user.firstname}, your duty started at ${user.duty.startTime}. Please mark your attendance.`,
        data: { type: "DUTY_REMINDER", url: "/attendence" },
      });
    }

    return res.status(200).json({ ok: true, reminded: !alreadyCheckedIn });
  } catch (error) {
    console.error("Check-in reminder webhook error:", error);
    return res.status(500).json({ error: "Failed to process check-in reminder" });
  }
}

// POST /api/qstash/webhook/checkout-reminder
export async function checkoutReminderWebhook(req, res) {
  try {
    if (!(await isValidQStashRequest(req))) {
      return res.status(401).json({ error: "Invalid QStash signature" });
    }

    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ error: "userId is required" });

    const user = await User.findById(userId).select("+fcmTokens duty firstname active");
    if (!user?.active) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const openAttendance = await Attendence.findOne({
      user: userId,
      status: { $in: ["Present", "Half-day"] },
      checkOutTime: null,
    });

    if (openAttendance) {
      await sendNotification(user, {
        title: `Hello ${user.firstname || "there"}, Time to Check Out Soon!`,
        body: `Your duty ends in 15 minutes (${user.duty.endTime}). Please remember to clock out.`,
        data: { type: "checkout_reminder", url: "/attendence" },
      });
    }

    return res.status(200).json({ ok: true, reminded: Boolean(openAttendance) });
  } catch (error) {
    console.error("Checkout reminder webhook error:", error);
    return res.status(500).json({ error: "Failed to process checkout reminder" });
  }
}

// POST /api/qstash/webhook/auto-checkout
export async function autoCheckoutWebhook(req, res) {
  try {
    if (!(await isValidQStashRequest(req))) {
      return res.status(401).json({ error: "Invalid QStash signature" });
    }

    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ error: "userId is required" });

    const user = await User.findById(userId).select("duty active");
    if (!user?.active) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const openAttendance = await Attendence.findOne({
      user: userId,
      status: { $in: ["Present", "Half-day"] },
      checkOutTime: null,
    });

    if (openAttendance) {
      const now = new Date();
      const hoursWorked = (now - new Date(openAttendance.checkInTime)) / (1000 * 60 * 60);

      openAttendance.checkOutTime = now;
      openAttendance.totalWorkingHours = hoursWorked > 0 ? Number(hoursWorked.toFixed(2)) : 0;
      openAttendance.history.push({
        action: "CHECK_OUT",
        status: openAttendance.status,
        changedBy: userId,
        reason: `Automatic checked out 10m after duty end (${user.duty?.endTime})`,
        date: now,
      });

      await openAttendance.save();
    }

    return res.status(200).json({ ok: true, autoCheckedOut: Boolean(openAttendance) });
  } catch (error) {
    console.error("Auto-checkout webhook error:", error);
    return res.status(500).json({ error: "Failed to process auto-checkout" });
  }
}