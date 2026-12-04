import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

/** Reminders are local phone notifications; the website has none. */
export const NOTIFICATIONS_SUPPORTED = Platform.OS !== 'web';

export type ReminderPermission = {
  granted: boolean;
  /** false once the user said no in the system dialog — only Settings can change it then. */
  canAskAgain: boolean;
};

export async function getReminderPermission(): Promise<ReminderPermission> {
  if (!NOTIFICATIONS_SUPPORTED) return { granted: false, canAskAgain: false };
  try {
    const p = await Notifications.getPermissionsAsync();
    return { granted: p.granted, canAskAgain: p.canAskAgain };
  } catch {
    return { granted: false, canAskAgain: false };
  }
}

/** Asks the OS if it still may; otherwise opens the app's system settings. */
export async function enableReminders(): Promise<ReminderPermission> {
  const current = await getReminderPermission();
  if (current.granted || !NOTIFICATIONS_SUPPORTED) return current;
  if (current.canAskAgain) {
    try {
      const p = await Notifications.requestPermissionsAsync();
      return { granted: p.granted, canAskAgain: p.canAskAgain };
    } catch {
      return current;
    }
  }
  await Linking.openSettings().catch(() => undefined);
  return current;
}
