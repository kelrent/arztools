import logger from '~/logger';
import axios from 'axios';
import { IResponseLauncherStats } from '~/types';

export default async (): Promise<IResponseLauncherStats | false> => {
  try {
    const url = 'https://api.arizona-five.com/launcher/servers';
    const response = await axios.get<IResponseLauncherStats>(url);
    return response.data;
  } catch (err) {
    logger.error('Ошибка получения статистики лаунчера:', err);
    return false;
  }
};
