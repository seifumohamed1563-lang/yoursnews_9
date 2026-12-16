export type BrowserPushStatus =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied';

export function getBrowserPushStatus(): BrowserPushStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserPushPermission(): Promise<BrowserPushStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function triggerBrowserPushNotification(params: {
  title: string;
  body: string;
  tag?: string;
  onClick?: () => void;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(params.title, {
          body: params.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: params.tag,
        });
        return true;
      }
    }

    const n = new Notification(params.title, {
      body: params.body,
      icon: '/pwa-192x192.png',
      tag: params.tag,
    });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore window focus restrictions
      }
      params.onClick?.();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
