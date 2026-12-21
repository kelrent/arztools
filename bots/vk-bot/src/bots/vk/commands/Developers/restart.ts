import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import vk from '~/bots/vk';
import gitService from '~/services/git.service';
import stringSimilarity from 'string-similarity';

class RestartCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'restart',
        description: 'Выполнить перезагрузку бота или команды'
      },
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
    if (!args || args.length < 1) {
      await SendVK.usage(ctx, [
        `${ctx.userdata.cmdOnly} [action] [*]`,
        ``,
        `Доступные действия:`,
        `- bot (обычная перезагрузка бота)`,
        `- update (перезагрузка с обновлением из dev-ветки)`,
        `- cmd [name/alias] (перезагрузка команды)`,
        `- btn [name] (перезагрузка кнопки)`
      ].join('\n'));
      return;
    }

    let [action, name] = args;

    switch (action) {
      case 'bot':
        await SendVK.success(ctx, 'Перезагрузка бота...');
        process.exit(0);
      case 'update':
        const resPull = await gitService.pullFrom('dev');
        if (!resPull.success) {
          await SendVK.danger(ctx, "Не удалось выполнить git pull:\n\nОшибка: " + resPull.message);
          return;
        }

        const resMerge = await gitService.mergeFrom('dev');
        if (!resMerge.success) {
          await SendVK.danger(ctx, "Не удалось выполнить git merge:\n\nОшибка: " + resMerge.message);
          return;
        }

        const resPush = await gitService.pushTo('main');
        if (!resPush.success) {
          await SendVK.warn(ctx, "Не удалось выполнить git push, выполните вручную\n\nОшибка:" + resMerge.message);
        }

        await SendVK.success(ctx, "Бот обновлён из Dev-ветки, перезагрузка...");
        process.exit(0);
      case 'cmd':
        const allAliases = vk.getAllAliases().keys();
        const allCommands = vk.getAllCommands().keys();
        const commandsList = [...allCommands, ...allAliases].sort();

        if (!name) {
          await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} cmd [name/alias]\n\nДоступные варианты:\n` + commandsList.join(', '));
          return;
        }

        name = name.replace('/', '');

        if (vk.getCommand(name) === null) {
          const closest = stringSimilarity.findBestMatch(name, commandsList).bestMatch.target;
          await SendVK.danger(ctx, `Команда '${name}' не найдена. Возможно, вы имели ввиду '${closest}'?`);
          return;
        }

        if (await vk.reloadCommand(name)) {
          await SendVK.success(ctx, `Команда '${name}' перезагружена`);
        } else {
          await SendVK.danger(ctx, `Не удалось перезагрузить команду '${name}'`);
        }

        break;
      case 'btn':
        const allButtons = vk.getAllButtons().keys();
        const buttonsList = [...allButtons].sort();

        if (!name) {
          await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} btn [name]\n\nДоступные варианты:\n` + buttonsList.join(', '));
          return;
        }

        if (vk.getButton(name) === null) {
          const closest = stringSimilarity.findBestMatch(name, buttonsList).bestMatch.target;
          await SendVK.danger(ctx, `Кнопка '${name}' не найдена. Возможно, вы имели ввиду '${closest}'?`);
          return;
        }

        if (await vk.reloadButton(name)) {
          await SendVK.success(ctx, `Кнопка '${name}' перезагружена`);
        } else {
          await SendVK.danger(ctx, `Не удалось перезагрузить кнопку '${name}'`);
        }

        break;
      default:
        await SendVK.danger(ctx, `Неизвестное действие: ${action}`);
        break;
    }
  }
}

export default new RestartCommand();
