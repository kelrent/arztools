export default (startDate: string | Date, endDate: string | Date = new Date()): string => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new Error('Некорректный формат даты');
  }

  const diffSec = Math.floor((end.getTime() - start.getTime()) / 1000);
  const hourDiff = Math.floor(diffSec / 3600);
  const minDiff = Math.floor((diffSec % 3600) / 60);
  const secDiff = diffSec % 60;

  const parts = [];
  if (hourDiff > 0) parts.push(`${hourDiff} ч.`);

  if (minDiff > 0) parts.push(`${minDiff} мин.`);

  if (secDiff > 0 || parts.length === 0) parts.push(`${secDiff} сек.`);

  return parts.join(' ');
};
