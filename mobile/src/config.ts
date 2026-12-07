import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * عنوان الخادم الافتراضي (يمكن تغييره من داخل التطبيق: زر الحساب ← عنوان الخادم).
 * أثناء التطوير ضع عنوان IP لجهاز الكمبيوتر الذي يشغّل الـ API، مثل http://192.168.1.10:5080
 * وعند النشر ضع عنوان الخادم الحقيقي بـ https.
 */
const configured: string =
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ?? 'http://192.168.1.10:5080';

/** نسخة الكمبيوتر المرفوعة على نفس الخادم تستخدم عنوان الصفحة نفسها تلقائيًا */
function webOrigin(): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  const { origin, hostname } = window.location;
  return hostname === 'localhost' || hostname === '127.0.0.1' ? undefined : origin;
}

export const DEFAULT_API_URL: string = webOrigin() ?? configured;

export const DEVELOPER = {
  nameAr: 'المهندس شاكر حسين (أبو راشد)',
  nameEn: 'Eng. Shakir Hussein (Abu Rashid)',
  phone: '0550155368',
  phoneIntl: '+966550155368',
  email: 'shukomn@gmail.com',
};
