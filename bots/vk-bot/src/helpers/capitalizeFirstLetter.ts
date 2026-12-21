export default (val: string) => {
  return val.length <= 0 ? '' : val.charAt(0).toUpperCase() + val.slice(1);
};
