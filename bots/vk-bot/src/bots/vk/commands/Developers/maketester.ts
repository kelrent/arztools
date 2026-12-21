import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import toolsBadge from '~/helpers/toolsBadge';
import authService from '~/services/auth.service';
import discord from '~/bots/discord';
import pingUser from '~/helpers/pingUser';

const GUILD_ID = '1117532103568007288';
const ROLE_IDS = {
  arz: '1131588904160612502',
  rod: '1280209104698343566'
};

class MakeTesterCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'maketester', description: 'Назначить/снять бета тестера скрипта' },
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const hintUsage = `${ctx.userdata.cmdOnly} [auth_id] [arz/rod] [1/0]`;
    if (!args || args.length === 0) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    const user = Number(args[0]);
    const project = args[1];
    const is_make = args[2];

    if (!user || isNaN(user)) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    if (!['arz', 'rod'].includes(project)) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    if (!['1', '0'].includes(is_make)) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    const toolsAuth = await authService.findUser(user);
    if (!toolsAuth) {
      await SendVK.warn(ctx, 'Пользователь не найден в базе данных');
      return;
    }

    if (!toolsAuth.vk_id || !toolsAuth.ds_id) {
      await SendVK.warn(ctx, 'У пользователя не привязан VK или Discord!');
      return;
    }

    const result = { badge: "", role: "" };

    const badgeResponse = await toolsBadge(is_make === '1' ? 'add' : 'remove', toolsAuth.vk_id, 5);
    if (badgeResponse === -1) {
      result.badge = `❌ Ошибка ${is_make === '1' ? "выдачи" : "снятия"} значка`;
    } else {
      result.badge = `✅ Значок успешно ${is_make === '1' ? "выдан" : "снят"}`;
    }

    try {
      const guild = discord.guilds.cache.get(GUILD_ID);
      if (!guild) {
        throw new Error('Сервер не найден');
      }

      const roleId = ROLE_IDS[project as keyof typeof ROLE_IDS];
      const role = guild.roles.cache.get(roleId);
      if (!role) {
        throw new Error('Роль не найдена');
      }

      const member = await guild.members.fetch(toolsAuth.ds_id).catch(() => null);
      if (!member) {
        throw new Error('Пользователь не на сервере');
      }

      if (is_make === '1') {
        await member.roles.add(role);
        result.role = '✅ Роль успешно выдана';
      } else {
        await member.roles.remove(role);
        result.role = '✅ Роль успешно снята';
      }
    } catch (error: any) {
      result.role = `❌ Ошибка ${is_make === '1' ? "выдачи" : "снятия"} роли: ${error.message ?? "нет информации"}`;
    }

    await ctx.send([
      "Пользователь: " + await pingUser(toolsAuth.vk_id),
      "Проект: " + project === 'arz' ? 'ARIZONA PC' : 'RODINA PC',
      "",
      result.badge,
      result.role
    ].join('\n'));
  }
}

export default new MakeTesterCommand();
