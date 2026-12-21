import { MessageContext } from 'vk-io';
import pingUser from '~/helpers/pingUser';
import BaseCommand from '~/structures/BaseCommand';
import moderatorsService from '~/services/moderation.service';

class ModersCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'moders', description: 'Получение списка модераторов' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: false,
        category: 'Moderators',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const moders = await moderatorsService.findAllModerators();
    const modersList = await Promise.all(
      moders.map(async (moder, i) => {
        const pingModerator = await pingUser(moder.vkId);
        return `${i + 1}) ${pingModerator}`;
      })
    );

    await ctx.reply(`⚔ Модераторы чата:\n\n${modersList.join('\n')}`, {
      disable_mentions: true
    });
  }
}

export default new ModersCommand();
