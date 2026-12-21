export default (server: number | string, arizona: boolean, rodina: boolean, vicecity: boolean): boolean => {
  const n = Number(server);
  if (isNaN(n)) {
    return true;
  }

  let invalid = true;

  if (arizona && n > 0 && n < 200) {
    invalid = false;
  } else if (rodina && n > 500 && n < 700) {
    invalid = false;
  } else if (vicecity && [201, 1000].includes(n)) {
    invalid = false;
  }

  return invalid;
};
