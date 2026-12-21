export default (unix_1: number, unix2: number = Date.now() / 1000): number => {
  return Math.floor(Math.abs((unix2 - unix_1) / 86400));
};
