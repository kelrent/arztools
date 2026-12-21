import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import { WELCOME_MESSAGE } from '~/constants';

class HelpCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'help', description: 'Доступные команды' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: ['помощь', 'cmd', 'cmds', 'commands', 'команды'],
        devOnly: false,
        category: 'Main',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const allCommands = vk.getAllCommands();

    let any = false;
    const category = args[0] ? args[0].trim().toLowerCase() : 'all';
    const isDev = vk.isDeveloper(ctx.senderId);
    const emojis: { [key in number]: string } = {
      1: '1️⃣',
      2: '2️⃣',
      3: '3️⃣',
      4: '4️⃣',
      5: '5️⃣',
      6: '6️⃣',
      7: '7️⃣',
      8: '8️⃣',
      9: '9️⃣'
    };

    if (true) {
      if (['all', 'def'].includes(category)) {
        const commonCommands =
          '📃 Общие команды (/help def):\n' +
          allCommands
            .filter((cmd) => {
              if (cmd.settings.devOnly) {
                return false;
              }

              if (['none', 'auth', 'tools'].includes(cmd.settings.typeAccess)) {
                return true;
              }

              return false;
            })
            .map((cmd) => {
              let aliases = '';
              if (cmd.settings.aliases.length > 0) {
                aliases = ` (или: ${cmd.settings.aliases.join(', ')})`;
              }

              return `➖ /${cmd.data.name}${aliases} - ${cmd.data.description}${cmd.settings.disabled ? ' (Отключена)' : ''}`;
            })
            .join('\n');

        ctx.send({
          message: commonCommands,
          keyboard: ctx.isDM ? WELCOME_MESSAGE.keyboard : undefined
        });

        any = true;
      }
    }

    if (ctx.userdata.botUser?.isModerator || isDev) {
      if (['all', 'moder'].includes(category)) {
        const moderatorCommands =
          '👮 Команды модератора (/help moder):\n' +
          allCommands
            .filter((cmd) => {
              if (cmd.settings.devOnly) {
                return false;
              }

              if (cmd.settings.typeAccess === 'moderation') {
                return true;
              }

              const { specialAccess } = cmd.settings;
              if (specialAccess) {
                if (specialAccess.users?.includes(ctx.senderId)) {
                  return true;
                }
              }

              return false;
            })
            .map((cmd) => {
              let aliases = '';
              if (cmd.settings.aliases.length > 0) {
                aliases = ` (или: ${cmd.settings.aliases.join(', ')})`;
              }

              return `⚡ /${cmd.data.name}${aliases} - ${cmd.data.description}${cmd.settings.disabled ? ' (Отключена)' : ''}`;
            })
            .join('\n');

        ctx.send(moderatorCommands);
        any = true;
      }
    }

    if (ctx.userdata.adminUser) {
      if (['all', 'adm'].includes(category)) {
        const adminUser = ctx.userdata.adminUser!;

        const adminCommands =
          '📗 Команды Arizona Admins (/help adm):\n' +
          allCommands
            .filter((cmd) => {
              if (cmd.settings.devOnly) {
                return false;
              }

              if (cmd.settings.typeAccess === 'admins' && cmd.settings.access <= adminUser.access) {
                return true;
              }

              const { specialAccess } = cmd.settings;
              if (specialAccess) {
                if (specialAccess.users?.includes(ctx.senderId)) {
                  return true;
                }
              }

              return false;
            })
            .sort((a, b) => a.settings.access - b.settings.access)
            .map((cmd) => {
              let aliases = '';
              if (cmd.settings.aliases.length > 0) {
                aliases = ` (или: ${cmd.settings.aliases.join(', ')})`;
              }

              return `${emojis[cmd.settings.access] ?? '🅾️'} /${cmd.data.name}${aliases} - ${cmd.data.description}${cmd.settings.disabled ? ' (Отключена)' : ''}`;
            })
            .join('\n');

        ctx.send(adminCommands);
        any = true;
      }
    }

    if (ctx.userdata.techUser) {
      if (['all', 'tech'].includes(category)) {
        const techUser = ctx.userdata.techUser!;

        const techCommands =
          '🔐 Команды тех. раздела (/help tech):\n' +
          allCommands
            .filter((cmd) => {
              if (cmd.settings.devOnly) {
                return false;
              }

              if (cmd.settings.typeAccess === 'tech' && cmd.settings.access <= techUser.access) {
                return true;
              }

              const { specialAccess } = cmd.settings;
              if (specialAccess) {
                if (specialAccess.users?.includes(ctx.senderId)) {
                  return true;
                }

                const techUser = ctx.userdata.techUser;
                if (techUser && specialAccess.tech && techUser.access >= specialAccess.tech) {
                  return true;
                }
              }

              return false;
            })
            .sort((a, b) => a.settings.access - b.settings.access)
            .map((cmd) => {
              let aliases = '';
              if (cmd.settings.aliases.length > 0) {
                aliases = ` (или: ${cmd.settings.aliases.join(', ')})`;
              }

              let access = cmd.settings.access;
              if (cmd.settings?.specialAccess?.tech) {
                access = cmd.settings.specialAccess.tech;
              }

              return `${emojis[access] ?? '🅾️'} /${cmd.data.name}${aliases} - ${cmd.data.description}${cmd.settings.disabled ? ' (Отключена)' : ''}`;
            })
            .join('\n');

        ctx.send(techCommands);
        any = true;
      }
    }

    if (isDev) {
      if (['all', 'dev'].includes(category)) {
        const devCommands =
          '👑 Высшая лига (/help dev):\n' +
          allCommands
            .filter((cmd) => {
              if (cmd.settings.devOnly) {
                return true;
              }

              const { specialAccess } = cmd.settings;
              if (specialAccess) {
                if (specialAccess.users?.includes(ctx.senderId)) {
                  return true;
                }
              }

              return false;
            })
            .map((cmd) => {
              let aliases = '';
              if (cmd.settings.aliases.length > 0) {
                aliases = ` (или: ${cmd.settings.aliases.join(', ')})`;
              }

              return `♠ /${cmd.data.name}${aliases} - ${cmd.data.description}${cmd.settings.disabled ? ' (Отключена)' : ''}`;
            })
            .join('\n');

        ctx.send(devCommands);
        any = true;
      }
    }

    if (!any) {
      SendVK.warn(ctx, `Категория '${category}' не найдена или у вас нет доступа к ней`);
    }
  }
}

export default new HelpCommand();
