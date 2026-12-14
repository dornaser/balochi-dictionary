/**
 * نرمال‌سازی متن برای جست‌وجو
 * هدف: چند شکل نوشتاری یک کلمه، به یک شکل واحد تبدیل شود.
 */

// حذف اعراب، کشیده و نشانه‌های بدون اثر در جست‌وجو
const DIACRITICS =
  /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C\u200D\u200E\u200F]/g;

// یکسان‌سازی حروف عربی/فارسی/بلوچی که شکل مشابه دارند
const CHAR_MAP: Record<string, string> = {
  // ی
  ي: "ی",
  ى: "ی",
  ئ: "ی",
  ێ: "ی",
  ېٰ: "ی",
  ے: "ی",
  // ک
  ك: "ک",
  // ه
  ة: "ه",
  ە: "ه",
  ھ: "ه",
  ہ: "ه",
  // الف
  أ: "ا",
  إ: "ا",
  ٱ: "ا",
  آ: "ا",
  // و
  ؤ: "و",
};

// ارقام فارسی و عربی → انگلیسی
const DIGITS: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

export function normalize(input: string): string {
  if (!input) return "";

  let text = input.normalize("NFKC");

  text = text.replace(DIACRITICS, "");

  let out = "";
  for (const ch of text) {
    out += CHAR_MAP[ch] ?? DIGITS[ch] ?? ch;
  }

  return out
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ") // حذف علائم نگارشی
    .replace(/\s+/g, " ")
    .trim();
}
