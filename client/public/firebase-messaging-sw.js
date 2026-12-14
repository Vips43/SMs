console.log("[Firebase SW] Loaded");

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js",
);

const firebaseConfig = {
  apiKey: "AIzaSyDDyEFuwkrJ1XQpr1oU4Fa9CUybUnSCx9E",
  authDomain: "notification-9d3ab.firebaseapp.com",
  projectId: "notification-9d3ab",
  storageBucket: "notification-9d3ab.firebasestorage.app",
  messagingSenderId: "168780514012",
  appId: "1:168780514012:web:2492ad8ed9d135f615ea19",
  measurementId: "G-VJYRL67T9K",
};

// Required before calling firebase.messaging()
firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Background messages (runs only for data-only payloads;
// payloads with a top-level `notification` block are displayed automatically by FCM)
messaging.onBackgroundMessage((payload) => {
  console.log("[Firebase SW] Background message:", payload);

  if (payload.notification) return;

  const title = payload?.data?.title || "Hello! Your Duty time has changed";
  const body = payload?.data?.body || "Your shift has been updated.";
  const url = payload?.data?.url || "/attendance";

  return self.registration.showNotification(title, {
    body,
    icon: "/vite.svg",
    badge: "/vite.svg",
    data: { url },
  });
});

// Single notificationclick handler
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetPath =
    event.notification.data?.FCM_MSG?.data?.url ||
    event.notification.data?.url ||
    "/attendance";

  const fullUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (
            client.url.startsWith(self.location.origin) &&
            "focus" in client
          ) {
            client.navigate(fullUrl);
            return client.focus();
          }
        }
        return clients.openWindow(fullUrl);
      }),
  );
});
