import { Receiver } from "@upstash/qstash";
import { getMessaging } from "firebase-admin/messaging";
import User from "../models/userModel.js";
import Attendence from "../models/attendenceModel.js";
import { startEndDate } from "../services/emp.service.js";

const receiver = new Receiver({
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
});

// Convert HH:mm into minutes
function parseTime(time) {
  if (!time || typeof time !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
}

// Get current time in IST
function getISTMinutes() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const hours = Number(parts.find((part) => part.type === "hour").value);
  const minutes = Number(parts.find((part) => part.type === "minute").value);
  return hours * 60 + minutes;
}

// Check whether duty started at least 10 minutes ago
function isReminderDue(duty, nowMinutes) {
  const start = parseTime(duty?.startTime);
  const end = parseTime(duty?.endTime);

  if (start === null || end === null) return false;

  const shiftDuration = (end - start + 1440) % 1440;
  if (shiftDuration === 0) return false;
  const elapsed = (nowMinutes - start + 1440) % 1440;
  if (elapsed >= shiftDuration) return false;

  return elapsed >= 10;
}

export async function dutyStartWebhook(req, res) {
  try {
    const signature = req.get("Upstash-Signature");

    const rawBody = req.rawBody;

    // Skip signature verification only during local development
    if (process.env.NODE_ENV === "prodcution") {
      if (!signature || typeof rawBody !== "string") {
        return res.status(401).json({
          error: "Missing QStash signature or raw body",
        });
      }

      const isValid = await receiver.verify({
        signature,
        body: rawBody,
      });

      if (!isValid) {
        return res.status(401).json({
          error: "Invalid QStash signature",
        });
      }
    }

    const { startOfDay, endOfDay } = startEndDate();
    const now = new Date();
    const nowMinutes = getISTMinutes();

    // Employees who already checked in today
    const checkedInIds = await Attendence.distinct("user", {
      createdAt: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    });

    // Find active employees who have not checked in
    const users = await User.find({
      active: true,
      _id: { $nin: checkedInIds },
    }).select("+fcmTokens duty reminders firstname");

    let sent = 0;
    let skipped = 0;

    for (const user of users) {
      if (!isReminderDue(user.duty, nowMinutes)) {
        skipped++;
        console.log(user.firstname + " no reminder due");
        continue;
      }

      const tokens = (user.fcmTokens || [])
        .map((item) => item.token)
        .filter(Boolean);

      if (tokens.length === 0) {
        skipped++;
        console.log(user.firstname + " no tokens ");
        continue;
      }

      // Mark reminder before sending to prevent duplicates
      const result = await User.updateOne(
        {
          _id: user._id,
          $or: [
            { "reminders.checkin": { $exists: false } },
            { "reminders.checkin": null },
            { "reminders.checkin": { $lt: startOfDay } },
          ],
        },
        {
          $set: {
            "reminders.checkin": now,
          },
        },
      );

      // Already reminded today
      if (result.modifiedCount === 0) {
        skipped++;
        console.log(user.firstname + " no results found ");
        continue;
      }

      const response = await getMessaging().sendEachForMulticast({
        tokens,
        notification: {
          title: "Duty Check-in Reminder",
          body: `${user.firstname} Your duty started at ${user.duty.startTime}. Please mark your attendance.`,
        },
        data: {
          type: "DUTY_REMINDER",
          userId: String(user._id),
        },
      });

      // Remove invalid FCM tokens
      const invalidTokens = response.responses
        .map((item, index) =>
          !item.success &&
          item.error?.code === "messaging/registration-token-not-registered"
            ? tokens[index]
            : null,
        )
        .filter(Boolean);

      if (invalidTokens.length > 0) {
        await User.updateOne(
          { _id: user._id },
          {
            $pull: {
              fcmTokens: {
                token: { $in: invalidTokens },
              },
            },
          },
        );
      }

      sent += response.successCount;
    }

    return res.status(200).json({
      ok: true,
      checkedEmployees: await User.countDocuments(),
      sent,
      skipped,
    });
  } catch (error) {
    console.error("Duty reminder webhook error:", error);

    return res.status(500).json({
      error: "Failed to send duty reminders",
    });
  }
}
