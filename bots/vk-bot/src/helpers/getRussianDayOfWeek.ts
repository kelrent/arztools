export default (date: Date, full: boolean = true) => {
  const daysOfWeek = !full ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] : ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const dayIndex = date.getUTCDay(); //
  return daysOfWeek[dayIndex];
};
