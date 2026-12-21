import vk from '~/bots/vk';
import logger from '~/logger';

export default async (senderId: number, peer_id: number): Promise<boolean> => {
  try {
    const members = await vk.client.api.messages.getConversationMembers({ peer_id });

    return members.items.some((member) => {
      return member.member_id === senderId && (member.is_admin || member.is_owner);
    });
  } catch (error) {
    logger.error(error);
    return false;
  }
};
