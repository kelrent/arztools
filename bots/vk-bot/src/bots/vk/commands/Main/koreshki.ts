import { APIError } from 'vk-io';
import { MessageContext } from 'vk-io';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import { dateToHuman } from '~/helpers/dateFormatHelper';

class KoreshkiCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'koreshki',
        description: 'Список самых старых участников беседы (олды)'
      },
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
        .filter((member) => member.member_id > 0)
        .sort((a, b) => a.join_date - b.join_date)
        .slice(0, 10);
      const koreshki = await Promise.all(
        members.map(async (member, i) => {
          const diff = Math.floor((Date.now() - member.join_date * 1000) / 1000);
          let time;
          if (diff >= 86400) {
            time = `${Math.floor(diff / 86400)} дн.`;
          } else if (diff >= 3600) {
            time = `${Math.floor(diff / 3600)} ч.`;
          } else if (diff >= 60) {
            time = `${Math.floor(diff / 60)} мин.`;
          } else {
            time = `${diff} сек.`;
          }

          const date = dateToHuman(new Date(member.join_date * 1000));
          const fullName = (await getFullNameById(member.member_id)).name;

          return `${i + 1}) [id${member.member_id}|${fullName}] с ${date} (${time})`;
        })
      );
      await ctx.reply(`🤗 Список олдов этой беседы:\n\n${koreshki.join('\n')}`, {
        disable_mentions: true
      });
    } catch (error) {
      if (error instanceof APIError) {
        await SendVK.danger(ctx, `Не удалось получить список олдов!\nПричина: ${error.message}`);
      }
    }
  }
}

export default new KoreshkiCommand();
