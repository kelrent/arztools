export default (email: string): boolean => {
  return String(email).match(/^\S+@\S+\.\S+$/) !== null;
};
