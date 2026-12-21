import axios from 'axios';
import logger from '~/logger';
import cacheService from '~/services/cache.service';

export default async () => {
  const cacheKey = 'bitcoin_price';
  const cached = await cacheService.get<number>(cacheKey);
  if (cached) {
    return Number(cached) | 0;
  }

  const url = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd';

  try {
    const response = await axios.get(url);
    const price = Number(response.data.bitcoin.usd) | 0;
    await cacheService.set(cacheKey, price, { lifetime: 3600 });
    return price;
  } catch (error) {
    logger.error('Ошибка при получении данных о курсе биткоина:', error);
    return 0;
  }
};
