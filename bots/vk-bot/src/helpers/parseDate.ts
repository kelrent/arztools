export default (dateString: string) => {
  const parts = dateString.split('.');
  if (parts.length === 3) {
    const day = parts[0];
    const month = parts[1];
    const year = parts[2];

    return `${year}-${month}-${day}`;
  }

  return '1970-01-01';
};
