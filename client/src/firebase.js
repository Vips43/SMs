import { initializeApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
} from "firebase/messaging";

const VAPID_KEY =
  "BFvAIhcFnJUO37L-1cu7dG2Igj_GIiWvqMxQyoK_6FQiJhR2M9E0Fn0Iq7aRmjPNwjdIpECli1MCNTYhuhl9ZCo";

const EXPECTED_KEY_B64 =
  "BFvAIhcFnJUO37L-1cu7dG2Igj_GIiWvqMxQyoK_6FQiJhR2M9E0Fn0Iq7aRmjPNwjdIpECli1MCNTYhuhl9ZCo";

const app = initializeApp({
  apiKey: "AIzaSyDDyEFuwkrJ1XQpr1oU4Fa9CUybUnSCx9E",
  authDomain: "notification-9d3ab.firebaseapp.com",
  projectId: "notification-9d3ab",
  storageBucket: "notification-9d3ab.firebasestorage.app",
  messagingSenderId: "168780514012",
  appId: "1:168780514012:web:2492ad8ed9d135f615ea19",
  measurementId: "G-VJYRL67T9K",
});

const messaging = getMessaging(app);

const toBase64 = (buffer) =>
  buffer ? btoa(String.fromCharCode(...new Uint8Array(buffer))) : null;

export const requestForToken = async () => {
  try {
    const vapidKey =
      "BKHyHYzB2d1ecg5HgPs6ETzb2-jAq8c0uRuQU2JyPo6pg5ijFEJGRhiEaqjyZPFL9p_JoenPeq57QGtydvAJIlQ";

    if (!("serviceWorker" in navigator)) return null;

    if (Notification.permission !== "granted") {
      const permission = await Notification.requestPermission();

      if (permission !== "granted") return null;
    }

    // Keep the existing root service worker.
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });

    await navigator.serviceWorker.ready;

    let existingSub = await registration.pushManager.getSubscription();

    // Remove an old subscription if its VAPID key differs.
    if (
      existingSub &&
      toBase64(existingSub.options?.applicationServerKey) !== EXPECTED_KEY_B64
    ) {
      await existingSub.unsubscribe();
      existingSub = null;
    }

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    return token || null;
  } catch (error) {
    console.error("FCM token generation error:", error);
    return null;
  }
};

export const onForegroundMessage = (callback) => {
  return onMessage(messaging, callback);
};
