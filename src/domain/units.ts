export const toTenthMm = (mm: number) => Math.round(mm * 10);
export const fromTenthMm = (value: number) => value / 10;
export const roundMm = (mm: number) => fromTenthMm(toTenthMm(mm));
