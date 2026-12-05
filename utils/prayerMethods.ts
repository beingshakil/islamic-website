export const CALCULATION_METHODS: Record<string, string> = {
  '1': 'University of Islamic Sciences, Karachi',
  '2': 'Islamic Society of North America (ISNA)',
  '3': 'Muslim World League',
  '4': 'Umm Al-Qura University, Makkah',
  '5': 'Egyptian General Authority of Survey',
  '7': 'Institute of Geophysics, University of Tehran',
  '8': 'Gulf Region',
  '9': 'Kuwait',
  '10': 'Qatar',
  '11': 'Majlis Ugama Islam Singapura, Singapore',
  '12': 'Union Organization islamic de France',
  '13': 'Diyanet İşleri Başkanlığı, Turkey',
};

export const JURISTIC_METHODS: Record<string, string> = {
  '0': 'Standard (Shafi, Maliki, Hambali)',
  '1': 'Hanafi',
};

const KARACHI_COUNTRIES = new Set(['bangladesh', 'pakistan', 'india', 'afghanistan']);
const ISNA_COUNTRIES = new Set(['united states', 'united states of america', 'usa', 'us', 'canada']);
const UMM_AL_QURA_COUNTRIES = new Set(['saudi arabia', 'kingdom of saudi arabia', 'ksa']);

/** Country-based default calculation method and Asr school (matches backend defaults). */
export function getDefaultMethodForCountry(country?: string): { method: string; school: string } {
  const normalized = (country || '').trim().toLowerCase();
  if (KARACHI_COUNTRIES.has(normalized)) return { method: '1', school: '1' };
  if (ISNA_COUNTRIES.has(normalized)) return { method: '2', school: '0' };
  if (UMM_AL_QURA_COUNTRIES.has(normalized)) return { method: '4', school: '0' };
  return { method: '3', school: '0' };
}

export function getMethodLabel(country?: string, explicitMethod?: string): string {
  const id = explicitMethod || getDefaultMethodForCountry(country).method;
  return CALCULATION_METHODS[id] || CALCULATION_METHODS['3'];
}

export function getJuristicLabel(country?: string, explicitSchool?: string): string {
  const id = explicitSchool || getDefaultMethodForCountry(country).school;
  return JURISTIC_METHODS[id] || JURISTIC_METHODS['0'];
}

/** Current wall-clock hour, minute, second in an IANA timezone (falls back to local clock). */
export function getTimePartsInZone(timezone?: string, date = new Date()) {
  const options: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    ...(timezone ? { timeZone: timezone } : {}),
  };
  try {
    const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(date);
    const get = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    let hour = get('hour');
    if (hour === 24) hour = 0;
    return { hour, minute: get('minute'), second: get('second') };
  } catch {
    return { hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() };
  }
}
