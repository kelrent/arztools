import TimeAgo from 'javascript-time-ago';
import en from 'javascript-time-ago/locale/en';
import ru from 'javascript-time-ago/locale/ru';

let isInitialized = false;

export function initializeTimeAgo(): void {
  if (isInitialized) {
    return;
  }

  try {
    TimeAgo.addDefaultLocale(en);
    TimeAgo.addLocale(ru);
    isInitialized = true;
  } catch {
    try {
      TimeAgo.addLocale(ru);
    } catch {}
    isInitialized = true;
  }
}

export function getTimeAgo(): TimeAgo {
  initializeTimeAgo();
  return new TimeAgo('ru-RU');
}

export function getTimeAgoEn(): TimeAgo {
  initializeTimeAgo();
  return new TimeAgo('en-US');
}
