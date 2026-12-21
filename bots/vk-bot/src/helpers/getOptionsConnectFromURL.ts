import { ConnectionOptions } from 'mysqldump';

/**
 * Разбирает URL соединения с базой данных и возвращает объект ConnectionOptions.
 *
 * @param {string} URL - URL соединения с базой данных.
 * @returns {ConnectionOptions | undefined} - Объект ConnectionOptions или undefined в случае ошибки разбора.
 */
export default (URL: string): ConnectionOptions | undefined => {
  const regex = /^(.*?)(?::(.*?))?@(.*?)(?::(\d+))?(?:\/(.*))?$/;

  const trimmed = URL.replace(/^[^@]*?:\/\//, '').split('?')[0];
  const match = trimmed.match(regex);

  if (!match) {
    return undefined;
  }

  const [, user, password, host, port, rest] = match;
  const [database] = rest ? rest.split('/') : [''];

  return {
    user,
    password: password || '',
    host,
    port: port ? Number(port) : undefined,
    database
  };
};
