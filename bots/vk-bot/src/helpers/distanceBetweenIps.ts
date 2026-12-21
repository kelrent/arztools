import { IDistanceBetweenIps } from '~/types';
import fetchIpLocation from '~/helpers/fetchIpLocation';
import getDistanceFromLatLonInKm from '~/helpers/getDistanceFromLatLonInKm';

export default async (ip1: string, ip2: string): Promise<IDistanceBetweenIps> => {
  ip1 = ip1.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/)?.[0] || '';
  ip2 = ip2.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/)?.[0] || '';
  const res = <IDistanceBetweenIps>{};
  const _ip1 = await fetchIpLocation(ip1);
  const _ip2 = await fetchIpLocation(ip2);
  res.ip1_location = _ip1 ? _ip1.location : 'Неизвестно';
  res.ip1_country = _ip1 ? _ip1.country : 'Неизвестно';
  res.ip1_city = _ip1 ? _ip1.city : 'Неизвестно';
  res.ip1_as = _ip1 ? _ip1.as : 'Неизвестно';
  res.ip1_type = _ip1 ? (_ip1.mobile ? 'Мобильный' : _ip1.hosting ? 'Хостинг' : _ip1.proxy ? 'VPN' : 'Обычный') : 'Неизвестно';
  res.ip2_location = _ip2 ? _ip2.location : 'Неизвестно';
  res.ip2_country = _ip2 ? _ip2.country : 'Неизвестно';
  res.ip2_city = _ip2 ? _ip2.city : 'Неизвестно';
  res.ip2_as = _ip2 ? _ip2.as : 'Неизвестно';
  // @ts-ignore
  res.ip2_type = _ip1
    ? // @ts-ignore
      _ip2.mobile
      ? 'Мобильный'
      : // @ts-ignore
        _ip2.hosting
        ? 'Хостинг'
        : // @ts-ignore
          _ip2.proxy
          ? 'VPN'
          : 'Обычный'
    : 'Неизвестно';
  if (!_ip1 || !_ip2) {
    res.distance = 0;
  } else {
    res.distance = getDistanceFromLatLonInKm(_ip1.lat, _ip1.lon, _ip2.lat, _ip2.lon);
  }

  return res;
};
