export default (then: string) => {
  const birthDate = new Date(then);
  const today = new Date();
  const diff = today.getFullYear() - birthDate.getFullYear();

  return today.getMonth() > birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate()) ? diff : diff - 1;
};
