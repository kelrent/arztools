export default (val: string) => {
  return val.length <= 0 ? '' : val.charAt(0).toLowerCase() + val.slice(1);
};
