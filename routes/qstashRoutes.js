import { Router } from "express";
import {
  autoCheckoutWebhook,
  checkinReminderWebhook,
  checkoutReminderWebhook,
  dailySyncWebhook,
} from "../controllers/qstash.js";

const qstashRoutes = Router();

qstashRoutes.post("/webhook/checkin-reminder", checkinReminderWebhook);
qstashRoutes.post("/webhook/checkout-reminder", checkoutReminderWebhook);
qstashRoutes.post("/webhook/auto-checkout", autoCheckoutWebhook);

qstashRoutes.post("/webhook/daily-sync", dailySyncWebhook);
qstashRoutes.post("/webhook/checkin-reminder", checkinReminderWebhook);

export default qstashRoutes;
