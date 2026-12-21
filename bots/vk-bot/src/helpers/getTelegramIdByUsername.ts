import { Api } from 'telegram';
import tg from '~/bots/telegram';

export default async (username: string) => {
  try {
    const cleanUsername = username.replace('@', '');
    const user = await tg.client.getEntity(`@${cleanUsername}`);
    if (user instanceof Api.User && user.id) {
      return user.id;
    }
  } catch {}

  return null;
};
