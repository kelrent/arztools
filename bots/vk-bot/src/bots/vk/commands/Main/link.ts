import { MessageContext } from 'vk-io';
import { LINKS } from '~/constants';
import BaseCommand from '~/structures/BaseCommand';

class LinkCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'link', description: 'Ссылки на наши ресурсы' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: ['links'],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (process.env.ZENO_LOCAL) {
      await ctx.reply('Zeno Tools · Arizona Swag');
      return;
    }
    const links = ['📢 Полезные ссылки Zeno Tools:'];
    links.push('');

    links.push(`🤍 Официальный сайт: ${LINKS.website}`);
    links.push(`💚 Авторизация в Zeno Tools: ${LINKS.authTechTools}`);
    links.push(`💛 Админская система: ${LINKS.authTechAdmin}`);
    links.push(`🩵 Лидерская система: ${LINKS.authTechLeader}`);
    links.push(`💜 Discord-Сервер: ${LINKS.discordServer}`);
    links.push(`💙 Мастерская разработчиков: ${LINKS.telegramChannel}`);
    links.push(`❤ Общий чат: ${LINKS.chatGeneral}`);
    links.push(`💖 Чат администраторов [Arizona RolePlay]: ${LINKS.chatAdminsArizona}`);
    links.push(`🧡 Чат администраторов [Rodina RolePlay]: ${LINKS.chatAdminsRodina}`);
    links.push('');
    links.push('⚠ Если Вы были исключены из чата администраторов, то можете вернуться через команду /join');
    await ctx.reply(links.join('\n'), {
      dont_parse_links: true,
      disable_mentions: true
    });
  }
}

export default new LinkCommand();
