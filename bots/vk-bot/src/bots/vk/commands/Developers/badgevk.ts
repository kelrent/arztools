import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import toolsBadge from '~/helpers/toolsBadge';
import toolsService from '~/services/tools.service';
import authService from '~/services/auth.service';

class BadgeVKCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'badgevk', description: 'Выдача/снятие значков (по VK)' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 0,
        typeAccess: 'none',
        aliases: ['badge'],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  async badgeListTools() {
    const badgeTools = await toolsService.getBadges();
    if (!badgeTools.length) {
      return '⛔ | Значки отсутствуют';
    }

    if (badgeTools.length < 1) {
      return '⛔ | Запрос списка значков вернул нулевой ответ!';
    }

    const badgeArray: string[] = ['⚙️ Список значков, доступных к выдаче:'];
    for (const badge of badgeTools) {
      const nums = await authService.getBadgeCount(badge.id);
      badgeArray.push(`[ID: ${badge.id}] ${badge.str_id} - ${badge.name} ${badge.id != 1 ? `(Имеют: ${nums})` : '(Все пользователи)'}`);
    }
    return badgeArray.join('\n');
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const badgeTools = await this.badgeListTools();
    const hintUsage = `${ctx.userdata.cmdOnly} [vk] [+/-badge]\n\n${badgeTools}`;
    if (!args || args.length === 0) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : await getMemberId(args[0] || '');
    const badgeId = args[ctx.hasReplyMessage ? 0 : 1];
    if (!memberId || memberId === -1 || !badgeId) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    const action = badgeId.startsWith('+') ? 'add' : badgeId.startsWith('-') ? 'remove' : 'none';
    if (action === 'none') {
      await SendVK.warn(ctx, 'Не указано действие с значком');
      return;
    }

    const badgeNameOrId = badgeId.replace(/^[+-]/, '');

    const users = await authService.getUsersByVkId(memberId);
    if (users.length < 1) {
      await SendVK.warn(ctx, 'Указанный пользователь не найден в Базе Данных!');
      return;
    }

    if (users.length > 1) {
      await SendVK.warn(ctx, 'В Базе Данных найдено больше одного аккаунта с данным ВК, обратитесь к разработчику!');
      return;
    }

    const user = users[0];
    const findBadge = await toolsService.findBadge(badgeNameOrId);

    if (!findBadge) {
      await SendVK.warn(ctx, 'Значок не найден в Базе Данных!');
      return;
    } else if (findBadge.id === 5) {
      await SendVK.usage(ctx, 'Используйте /maketester для управления тестерами скрипта!');
      return;
    }

    const badgesUser = JSON.parse(user.badges);
    const isHave = badgesUser ? badgesUser.includes(findBadge.id) : false;
    if (action === 'add' && isHave) {
      await SendVK.warn(ctx, `У пользователя уже есть значок «[id${user.vk_id}|${findBadge.name}]»`);
      return;
    }

    if (action === 'remove' && !isHave) {
      await SendVK.warn(ctx, `У пользователя нет значка «[id${user.vk_id}|${findBadge.name}]»`);
      return;
    }

    const result = await toolsBadge(action, Number(user.vk_id), findBadge.id);
    if (result === -1) {
      await SendVK.warn(ctx, 'Ошибка при выполнении запроса к Базе Данных!');
      return;
    }

    await SendVK.success(ctx, `Значок «[id${user.vk_id}|${findBadge.name}]» был успешно ${action === 'add' ? 'выдан' : 'снят'} пользователю!`);
  }
}

export default new BadgeVKCommand();
