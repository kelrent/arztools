import { MessageContext } from 'vk-io';
import linksService from '~/services/links.service';
import BaseCommand from '~/structures/BaseCommand';

class ListLinkCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'listlink', description: 'Список разрешённых ссылок в президиуме' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const links = await linksService.getLinksConfig();
    await ctx.send(`👀 Список разрешенных ссылок 👇\n\n${links.map((el, index) => `${index + 1}. ${el.link}`).join('\n')}\n\n🐧 Всего разрешенных ссылок: ${links.length}`);
  }
}

export default new ListLinkCommand();
