export default (startDate: Date, endDate: Date): { [date: string]: Record<string, number> } => {
  const dateArray: { [date: string]: Record<string, number> } = {};

  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const formattedDate = `${currentDate.getDate().toString().padStart(2, '0')}.${(currentDate.getMonth() + 1).toString().padStart(2, '0')}.${currentDate.getFullYear()}`;
    dateArray[formattedDate] = {
      online: 0,
      sessions: 0,
      login: 0,
      report: 0,
      ban: 0,
      kick: 0,
      mute: 0,
      jail: 0,
      repmute: 0,
      warn: 0,
      unban: 0,
      azp: 0,
      opra: 0,
      ao_chat: 0,
      pm: 0,
      recon: 0,
      admin_level: -1
    };
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return dateArray;
};
