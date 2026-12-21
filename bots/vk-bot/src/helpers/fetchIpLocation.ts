import axios from 'axios';

export default (ip: string) =>
  axios.get(`http://ip-api.com/json/${ip}?fields=status,message,as,country,regionName,city,lat,lon,mobile,proxy,hosting&lang=ru`).then((res) => {
    if (typeof res.data !== 'object' || res.data.status !== 'success') {
      return null;
    }

    return {
      location: `${res.data.country}, ${res.data.city}`,
      message: <string>res.data.message,
      as: <string>res.data.as,
      country: <string>res.data.country,
      regionName: <string>res.data.regionName,
      city: <string>res.data.city,
      lat: <number>res.data.lat,
      lon: <number>res.data.lon,
      mobile: <boolean>res.data.mobile,
      proxy: <boolean>res.data.proxy,
      hosting: <boolean>res.data.hosting
    };
  });
