/** Converts Persian/Arabic digits and +98 prefixes to a plain 09xxxxxxxxx mobile. */
export function normalizePhone(input: string): string {
  let value = input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d+]/g, "");
  if (value.startsWith("+98")) value = `0${value.slice(3)}`;
  else if (value.startsWith("0098")) value = `0${value.slice(4)}`;
  else if (value.startsWith("98") && value.length === 12) value = `0${value.slice(2)}`;
  else if (value.length === 10 && value.startsWith("9")) value = `0${value}`;
  return value;
}

export function isValidPhone(phone: string): boolean {
  return /^09\d{9}$/.test(phone);
}
