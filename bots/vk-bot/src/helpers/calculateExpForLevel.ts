export default (level: number) => {
  let totalExp = 8;
  const expIncrement = 4;

  for (let i = 3; i <= level; i++) {
    totalExp += expIncrement;
  }
  return totalExp;
};
