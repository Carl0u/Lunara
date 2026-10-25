import { PATIENTS_TEXTS } from './texts';

export interface Age {
  readonly years: number;
  readonly months: number;
}

function parts(isoDate: string): [number, number, number] {
  const [year, month, day] = isoDate.split('-').map(Number);
  return [year, month, day];
}

/**
 * Edad cumplida entre dos fechas "AAAA-MM-DD". Quien nació un 29 de febrero cumple el 1 de marzo
 * en los años que no son bisiestos.
 */
export function ageOn(birthDate: string, today: string): Age {
  const [by, bm, bd] = parts(birthDate);
  const [ty, tm, td] = parts(today);
  const months = (ty - by) * 12 + (tm - bm) - (td < bd ? 1 : 0);
  return { years: Math.floor(months / 12), months: Math.max(0, months) };
}

/** "34 años", "1 año"; a los menores de 1 año, "8 meses" o "1 mes" (decisión de T5). */
export function formatAge(age: Age): string {
  const t = PATIENTS_TEXTS.age;
  if (age.years >= 1) return age.years === 1 ? t.oneYear : t.years(age.years);
  return age.months === 1 ? t.oneMonth : t.months(age.months);
}
