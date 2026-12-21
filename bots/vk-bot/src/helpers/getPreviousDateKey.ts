export default (dateKey: string) => {
  const parts = dateKey.split('-').length > 1 ? dateKey.split('-') : dateKey.split('.');
  const day = parseInt(parts[0]);
  const month = parseInt(parts[1]);
  const year = parseInt(parts[2]);

  const currentDate = new Date(year, month - 1, day);

  // Вычитаем один день из даты
  currentDate.setDate(currentDate.getDate() - 1);

  // Получаем предыдущую дату в формате "dd-mm-yyyy"
  const previousDay = currentDate.getDate();
  const previousMonth = currentDate.getMonth() + 1;
  const previousYear = currentDate.getFullYear();
  return `${previousDay.toString().padStart(2, '0')}.${previousMonth.toString().padStart(2, '0')}.${previousYear}`;
};
