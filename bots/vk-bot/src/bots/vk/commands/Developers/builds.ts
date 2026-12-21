import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import logger from '~/logger';
import toolsService from '~/services/tools.service';

class BuildsCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'builds',
        description: 'Используемые версии Arizona Tools'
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
    const projectArg = args[0]?.toLowerCase();
    const versionArg = args[1] ? parseInt(args[1], 10) : null;

    const projects = ['Arizona RP', 'Rodina RP', 'Arizona V'];
    const info: Array<Record<string, any[]>> = [{}, {}, {}];

    const query = toolsService.generateQueryBuilds();

    switch (projectArg) {
      case 'arizona':
        query.andWhereBetween('server', [0, 199]);
        break;
      case 'rodina':
        query.andWhereBetween('server', [500, 699]).andWhereNot('server', 666);
        break;
      case 'five':
        query.andWhereBetween('server', [2000, 2199]);
        break;
      case undefined:
        break;
      default:
        await SendVK.danger(ctx, 'Проект указан неверно (arizona / rodina / five)');
        return;
    }

    if (versionArg) {
      query.andWhere('version', versionArg);
    }

    try {
      const users = await query;

      for (const user of users) {
        const projectIndex = this.getProjectIndex(Number(user.server));
        if (projectIndex === null) {
          continue;
        }

        const build = String(user.version);
        if (!info[projectIndex][build]) {
          info[projectIndex][build] = [];
        }

        info[projectIndex][build].push({
          nick: user.nick,
          server: user.server,
          online: Date.now() / 1000 - new Date(user.updated).getTime() / 1000 <= 60000
        });
      }

      const answer = this.buildResponse(info, projects, versionArg);
      if (!answer.length) {
        await SendVK.warn(ctx, 'Результатов не найдено!');
      }

      await ctx.reply(answer.join('\n'));
    } catch (error) {
      logger.error('Ошибка при обработке команды builds:', error);
      await SendVK.danger(ctx, 'Произошла ошибка при обработке данных.');
    }
  }

  private getProjectIndex(server: number): number | null {
    if (server >= 0 && server < 200) {
      return 0;
    }

    if (server >= 500 && server < 700) {
      return 1;
    }

    if (server >= 2000 && server < 2200) {
      return 2;
    }

    return null;
  }

  private buildResponse(info: Array<Record<string, any[]>>, projects: string[], showUsers: number | null): string[] {
    const response: string[] = ['⚙ Используемые версии за последние 24 часа:'];

    info.forEach((versions, projectIdx) => {
      if (!Object.keys(versions).length) {
        return;
      }

      response.push(`\n\n♥ ${projects[projectIdx]}:`);
      for (const [version, players] of Object.entries(versions)) {
        response.push(`🏷 Версия ${version} установлена у ${players.length} пользователя(ей)`);

        if (showUsers) {
          players.slice(0, 50).forEach((player, index) => {
            const isOnline = player.online ? '🟩' : '🟥';
            response.push(`${isOnline} ${player.nick} (server: ${player.server})`);

            if (index === 49 && players.length > 50) {
              response.push(`и еще ${players.length - 50} других..`);
            }
          });
        }
      }
    });

    if (!showUsers) {
      response.push('\n❔ Используйте /builds [arizona / rodina / five] [build], чтобы узнать кто именно использует ту или иную версию');
    }

    return response;
  }
}

export default new BuildsCommand();
