import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import serversService from '~/services/servers.service';

class ChangeUpCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'changeup', description: 'Отредактировать систему повышения' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 5,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    if (!args || args.length < 3) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [Тип назначения (0-4)] [Тип переменной (0-1)] [Уровень (1-3)] [Число]\n\nТипы назначения:\n0 - Обзвон\n1 - Лидерка\n2 - Восстановление\n3 - Перевод\n4 - Судья\n\nТипы переменной:\n0 - Дни\n1 - Доп. Репутация (-1 = сохранить текущую репутацию)\n\nУровень указывается таким, C КАКОГО нужно повышение.\nНапример: Если указать уровень 2, то установится со второго на третий уровень`
      );
      return;
    }

    const type = parseInt(args[0]);
    const variable = parseInt(args[1]);
    const level = parseInt(args[2]);
    const number = parseInt(args[3]);

    if (
      isNaN(type) ||
      isNaN(variable) ||
      isNaN(level) ||
      isNaN(number) ||
      type < 0 ||
      type > 4 ||
      variable < 0 ||
      variable > 1 ||
      level < 1 ||
      level > 3 ||
      (variable === 1 && number < -1) ||
      (variable === 0 && number < 0)
    ) {
      await SendVK.usage(
        ctx,
        `${ctx.userdata.cmdOnly} [Тип назначения (0-4)] [Тип переменной (0-1)] [Уровень (1-3)] [Число]\n\nТипы назначения:\n0 - Обзвон\n1 - Лидерка\n2 - Восстановление\n3 - Перевод\n4 - Судья\n\nТипы переменной:\n0 - Дни\n1 - Доп. репутация (-1 = сохранить текущую репутацию)\n\nУровень указывается таким, C КАКОГО нужно повышение.\nНапример: Если указать уровень 2, то установится со второго на третий уровень`
      );
      return;
    }

    const valuesVariables: { [key in number]: 'obzvon' | 'leader' | 'vosst' | 'perevod' | 'judge' } = {
      0: 'obzvon',
      1: 'leader',
      2: 'vosst',
      3: 'perevod',
      4: 'judge'
    };

    const valuesTypes: { [key in number]: 'days' | 'reputation' } = {
      0: 'days',
      1: 'reputation'
    };

    const translateTypes: { [key in number]: string } = {
      0: 'администраторов с обзвона',
      1: 'лидеров',
      2: 'восстановившихся администраторов',
      3: 'администраторов с перевода',
      4: 'судей'
    };

    const translateVariables: { [key in number]: string } = {
      0: 'дней',
      1: 'доп. репутации'
    };

    const valueVariable = valuesVariables[type];
    const valueTypes = valuesTypes[variable];

    if (!valuesVariables || !valuesTypes) {
      await SendVK.danger(ctx, 'Ошибка в переменных!');
      return;
    }

    const servers = await serversService.getServer(ctx.userdata.adminUser.server);
    if (!servers) {
      await SendVK.danger(ctx, `Сервер №${ctx.userdata.adminUser.server} не найден в базе данных!`);
      return;
    }

    const changeUp = JSON.parse(servers[valueVariable]) as unknown as Record<number, { days: number; reputation: number }>;
    const before = changeUp[level + 1][valueTypes];

    changeUp[level + 1][valueTypes] = number;

    await serversService.updateChangeUpByServerId(servers.id, valueVariable, changeUp);
    await ctx.send(
      `🤖 Система повышения 🤖\n\n👀 Изменено количество ${translateVariables[variable]} для ${translateTypes[type]} (c ${level}LVL на ${level + 1}LVL)\n➖ Прошлое значение: ${before}\n➕ Новое значение: ${number}`
    );
  }
}

export default new ChangeUpCommand();
