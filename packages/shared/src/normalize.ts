/**
 * نرمال‌سازی متن بلوچی، فارسی و انگلیسی
 *
 * normalize: برای جست‌وجو (شکل‌های مختلف یک حرف یکی می‌شوند)
 * canonical: برای ذخیره (املای اصلی کلمه حفظ می‌شود)
 */

// اعراب، کشیده، نیم‌فاصله و نشانه‌های نامرئی
const DIACRITICS =
  /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C\u200D\u200E\u200F]/g;

// یکسان‌سازی حروف مشابه
const CHAR_MAP: Record<string, string> = {
  // ی
  ي: "ی",
  ى: "ی",
  ئ: "ی",
  ێ: "ی",
  ې: "ی",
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
  ۆ: "و",
};

// رقم‌های فارسی (۰-۹) و عربی (٠-٩) به انگلیسی
function toLatinDigits(text: string): string {
  return text.replace(/[۰-۹٠-٩]/g, (d) => {
    const code = d.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

/** شکل ساده‌شده برای جست‌وجو */
export function normalize(input: string): string {
  if (!input) return "";

  const text = input.normalize("NFKC").replace(DIACRITICS, "");

  let out = "";
  for (const ch of text) {
    out += CHAR_MAP[ch] ?? ch;
  }

  return toLatinDigits(out)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ") // حذف علائم نگارشی
    .replace(/\s+/g, " ")
    .trim();
}

/** شکل استاندارد املا برای ذخیره (ے و ێ و ۆ حفظ می‌شوند) */
export function canonical(input: string | null | undefined): string {
  return (input ?? "")
    .normalize("NFC")
    .replace(/[\u0640\u200E\u200F]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim();
}
