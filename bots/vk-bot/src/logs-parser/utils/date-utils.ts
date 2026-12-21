function dateToDateOnly(date: string | Date): string {
  if (typeof date === 'string') {
    return date.split(' ')[0];
  }

  return date.toISOString().split('T')[0];
}

export function normalizeDateForCache(date: string | Date): string {
  return dateToDateOnly(date);
}
