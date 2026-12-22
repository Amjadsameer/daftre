export const callingCountries = [
  { code: '970', name: 'فلسطين' },
  { code: '972', name: 'إسرائيل' },
  { code: '962', name: 'الأردن' },
  { code: '20', name: 'مصر' },
  { code: '966', name: 'السعودية' },
  { code: '971', name: 'الإمارات' },
  { code: '961', name: 'لبنان' },
  { code: '963', name: 'سوريا' },
] as const;

function digits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(
    digit.charCodeAt(0) - (digit >= '۰' ? 0x06f0 : 0x0660),
  )).replace(/\D/g, '');
}

export function splitPhone(phone: string) {
  const number = digits(phone).replace(/^00/, '');
  const country = callingCountries.find(({ code }) => number.startsWith(code) && number.length >= code.length + 7);
  if (country) return { code: country.code as string, phone: number.slice(country.code.length) };
  // Unknown international codes must be selected explicitly, not guessed.
  return { code: '', phone };
}

export function whatsappNumber(phone: string, callingCode: string) {
  const code = digits(callingCode).replace(/^00/, '');
  if (!/^[1-9]\d{0,2}$/.test(code)) return null;
  let number = digits(phone);
  if (phone.trim().startsWith('+') || number.startsWith('00')) {
    number = number.replace(/^00/, '');
    if (!number.startsWith(code)) return null;
    number = number.slice(code.length);
  } else if (number.startsWith(code) && number.length >= code.length + 7) {
    number = number.slice(code.length);
  }
  number = number.replace(/^0+/, '');
  const result = code + number;
  return number.length >= 6 && result.length <= 15 ? result : null;
}