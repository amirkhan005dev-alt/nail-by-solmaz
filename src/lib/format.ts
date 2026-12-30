const digits = new Intl.NumberFormat("fa-IR");

export function toPersianNumber(value: number): string {
  return digits.format(value);
}

/** 850000 → «۸۵۰ هزار تومان» */
export function formatToman(amount: number): string {
  if (amount < 1_000_000 && amount % 1000 === 0) {
    return `${toPersianNumber(amount / 1000)} هزار تومان`;
  }
  return `${toPersianNumber(amount)} تومان`;
}

export function applyDiscount(amount: number, percent: number): number {
  return Math.round((amount * (100 - percent)) / 100);
}

/** Phone numbers keep their leading zero, unlike formatted amounts. */
export function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (digit) => toPersianNumber(Number(digit)));
}

/** Makes Arabic/Persian letter variants and half-spaces match while searching. */
export function normalizePersian(text: string): string {
  return text
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\s]+/g, "")
    .toLowerCase();
}
