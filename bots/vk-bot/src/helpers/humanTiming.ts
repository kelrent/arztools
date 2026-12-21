export default (lastAuth: string) => {
  const now = new Date();
  const lastAuthTime = new Date(lastAuth);

  if (isNaN(lastAuthTime.getTime())) {
    return 'неизвестно';
  }

  const diff = now.getTime() - lastAuthTime.getTime();

  if (diff < 0) {
    return '0 мин';
  }

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  let timeAgo = '';
  if (hours > 0) {
    timeAgo += `${hours} ч`;
  }

  if (minutes > 0) {
    if (timeAgo) {
      timeAgo += ', ';
    }

    timeAgo += `${minutes} мин`;
  }

  return timeAgo || '0 мин';
};
