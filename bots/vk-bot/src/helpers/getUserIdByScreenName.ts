import getUserMention from '~/helpers/getUserMention';
import vk from '~/bots/vk';

export default async (value: string) => {
  const id = await getUserMention(value);
  if (id === -1) {
    return -1;
  }

  try {
    const user = await vk.client.api.users.get({
      user_ids: [id]
    });
    if (!user.length) {
      return -1;
    }

    return user[0].id;
  } catch {
    return -1;
  }
};
