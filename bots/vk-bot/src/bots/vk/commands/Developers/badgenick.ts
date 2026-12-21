import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import toolsBadge from '~/helpers/toolsBadge';
import toolsService from '~/services/tools.service';
import authService from '~/services/auth.service';

class BadgeNickCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'badgenick', description: 'Выдача/снятие значков (по нику и серверу)' },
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
    const hintUsage = `${ctx.userdata.cmdOnly} [nick] [server] [+/-badge]\n\n${badgeTools}`;
    if (!args || args.length === 0) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    const playerNick = args[0];
    const playerServer = +args[1];
    const badgeId = args[2];

    if (!playerNick || !playerServer || !badgeId) {
      await SendVK.usage(ctx, hintUsage);
      return;
    }

    const action = badgeId.startsWith('+') ? 'add' : badgeId.startsWith('-') ? 'remove' : 'none';
    if (action === 'none') {
      await SendVK.warn(ctx, 'Не указано действие с значком');
      return;
    }

    const player = await toolsService.getUserByNickAndServer(playerNick, playerServer);
    if (!player || !player.auth_id) {
      await SendVK.warn(ctx, 'Указанный игрок не найден в Базе Данных! (1)');
      return;
    }

    const user = await authService.getUserById(player.auth_id);
    if (!user) {
      await SendVK.warn(ctx, 'Указанный игрок не найден в Базе Данных! (2)');
      return;
    }

    const badgeNameOrId = badgeId.replace(/^[+-]/, '');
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

    await SendVK.success(ctx, `Значок «[id${user.vk_id}|${findBadge.name}]» был успешно ${action === 'add' ? 'выдан' : 'снят'} пользователю! (${result})`);
  }
}

export default new BadgeNickCommand();
