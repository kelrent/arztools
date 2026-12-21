export default (id: string): boolean => {
  return /^\d{17,20}$/.test(id);
};
