import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';

class SuharikiCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'suhariki', description: 'Посмотреть новых участников беседы' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Main',
        canUseInDirect: false,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    try {
      const conversationMembers = await vk.client.api.messages.getConversationMembers({
        peer_id: ctx.peerId
      });
      const members = conversationMembers.items
        .filter((member) => {
          const diff = Math.floor((Date.now() - member.join_date * 1000) / 1000);
          return member.member_id > 0 && diff <= 86400;
        })
        .sort((a, b) => a.join_date - b.join_date);
      const suhariki = await Promise.all(
        members.map(async (member, i) => {
          const diff = Math.floor((Date.now() - member.join_date * 1000) / 1000);
          let time;
          if (diff >= 3600) {
            time = `${Math.floor(diff / 3600)} ч.`;
          } else if (diff >= 60) {
            time = `${Math.floor(diff / 60)} мин.`;
          } else {
            time = `${diff} сек.`;
          }

          const fullName = (await getFullNameById(member.member_id)).name;

          return `${i + 1}) [id${member.member_id}|${fullName}] - ${time} назад`;
        })
      );
      if (suhariki.length <= 0) {
        await ctx.reply('🤕 Новеньких нет!');
        return;
      }

      await ctx.reply(`🤗 Список новеньких (менее суток в беседе):\n\n${suhariki.join('\n')}`, {
        disable_mentions: true
      });
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Не удалось найти новеньких!\nПричина: ${error.message}`);
      }
    }
  }
}

export default new SuharikiCommand();
