import { useState, useEffect, useCallback } from 'react';

export function useNotification() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      setNotificationsEnabled(true);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if ('Notification' in window) {
      try {
        const permission = await Notification.requestPermission();
        setNotificationsEnabled(permission === 'granted');
      } catch {
        // Ignore permission request errors
      }
    }
  }, []);

  const showNotification = useCallback(
    (title: string, body: string) => {
      if (
        notificationsEnabled &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification(title, {
          body,
          icon: '/icon.svg',
          tag: 'pomodoro-timer',
        });
      }
    },
    [notificationsEnabled]
  );

  return { notificationsEnabled, requestPermission, showNotification };
}
