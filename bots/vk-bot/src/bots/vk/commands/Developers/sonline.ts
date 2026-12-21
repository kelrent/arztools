import { MessageContext } from 'vk-io';
import { LauncherProjectKeys } from '~/types';
import fetchLauncherStats from '~/helpers/fetchLauncherStats';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';

class SOnlineCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'sonline', description: 'Список серверов Arizona Games' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const info = await fetchLauncherStats();
    if (!info) {
      await SendVK.danger(ctx, 'Информация недоступна!');
      return;
    }

    const projects = {
      arizona: {
        name: 'Arizona RP',
        code: 'a',
        online: [0, 0, 0]
      },
      arizonaMobile: {
        name: 'Arizona Mobile',
        code: 'am',
        online: [0, 0, 0]
      },
      rodina: {
        name: 'Rodina RP',
        code: 'r',
        online: [0, 0, 0]
      },
      rodinaMobile: {
        name: 'Rodina Mobile',
        code: 'rm',
        online: [0, 0, 0]
      },
      arizonav: {
        name: 'Arizona V',
        code: 'av',
        online: [0, 0, 0]
      },
      village: {
        name: 'Жизнь в Деревне',
        code: 'v',
        online: [0, 0, 0]
      }
    } as Record<LauncherProjectKeys, { name: string; code: string; online: number[] }>;

    const projectCode = args[0];
    const serverId = args[1] ? parseInt(args[1]) : undefined;

    let allOnlineCount = 0;
    let allOnlineMax = 0;

    const resultMessages: string[] = [];

    for (const [projectKey, projectParams] of Object.entries(projects) as [LauncherProjectKeys, (typeof projects)[LauncherProjectKeys]][]) {
      const projectServers = info[projectKey];
      if (!projectServers) {
        continue;
      }

      if (projectCode && projectCode !== projectParams.code) {
        continue;
      }

      projectServers.sort((a, b) => a.number - b.number);

      for (const [index, server] of projectServers.entries()) {
        const status = server.online > 0 && !server.password;

        if (serverId && server.number === serverId) {
          resultMessages.push(`ℹ️ Сервер ${server.name}`);
          resultMessages.push(`ℹ️ Проект ${projectParams.name}`);
          resultMessages.push('');
          resultMessages.push(`❔ Состояние: ${status ? 'Доступен ✅' : 'Не доступен ⛔'}`);
          if (server.password) {
            resultMessages.push('🔑 Сервер закрыт на пароль');
          } else {
            const isFull = server.online >= server.maxplayers - 5;
            resultMessages.push(`🌐 Текущий онлайн: ${server.online} из ${server.maxplayers}${isFull ? ' 🔥' : ''}`);

            const avgOnline = Math.floor(server.plotPoints.reduce((sum, point) => sum + point.online, 0) / server.plotPoints.length);
            resultMessages.push(`🌐 Средний онлайн (${server.plotPoints.length} ч.): ${avgOnline}`);
          }

          const mult = [];
          if (server.donateMultiplier && server.donateMultiplier >= 2) {
            mult.push(`x${server.donateMultiplier} Donate`);
          }

          if (server.experienceMultiplier && server.experienceMultiplier >= 2) {
            mult.push(`x${server.experienceMultiplier} PayDay`);
          }

          if (mult.length === 0) {
            mult.push('Нет');
          }

          resultMessages.push('');
          resultMessages.push(`⭐ Акции: ${mult.join(' / ')}`);

          resultMessages.push('');
          resultMessages.push('🔗 Социальные сети:');
          resultMessages.push(`VK: ${server.vk || 'https://vk.ru/arizonastaterp'}`);
          resultMessages.push(`TG: ${server.tg || 'https://t.me/arizona_rpcom'}`);
          resultMessages.push('');
          resultMessages.push(`📡 Основной IP: ${server.ip}:${server.port}`);

          if (server.additionalIps.length > 0) {
            const additionalIps = server.additionalIps.filter((ip) => ip !== server.ip).map((ip) => `${ip}:${server.port}`);
            if (additionalIps.length > 0) {
              resultMessages.push(`➕ Дополнительны${additionalIps.length > 1 ? 'е' : 'й'} IP: ${additionalIps.join(', ')}`);
            }
          }

          await ctx.reply(resultMessages.join('\n'), {
            dont_parse_links: 1
          });
          return;
        } else if (!projectCode) {
          if (index === 0) {
            resultMessages.push(`\n🚩 Онлайн «${projectParams.name}»`);
          }

          const sid = server.number.toString().padStart(2, '0');
          let onlineStatus = `${server.online} / ${server.maxplayers}`;

          const mult = [];
          if (server.donateMultiplier && server.donateMultiplier >= 2) {
            mult.push(`x${server.donateMultiplier} Donate`);
          }

          if (server.experienceMultiplier && server.experienceMultiplier >= 2) {
            mult.push(`x${server.experienceMultiplier} PD`);
          }

          if (server.password) {
            onlineStatus = 'Под паролем 🔐';
          } else if (!status) {
            onlineStatus = 'Отключен 🪦';
          } else if (mult.length > 0) {
            onlineStatus += ` [${mult.join(' + ')}]`;
          }

          const isServerFull = server.online >= server.maxplayers - 5;
          const serverName = server.vk ? `@${new URL(server.vk).pathname.split('/').pop()} (${server.name || 'Unknown'})` : `@arizonastaterp (${server.name || 'Unknown'})`;

          resultMessages.push(`${status ? (isServerFull ? '🔥' : '✅') : '⛔'} [${sid}] ${serverName}: ${onlineStatus}`);

          allOnlineCount += status ? server.online : 0;
          allOnlineMax += server.maxplayers;
          projectParams.online[0] += status ? server.online : 0;
          projectParams.online[1] += server.maxplayers;
          projectParams.online[2] = 0;

          if (server.maxplayers === 0) {
            projectParams.online[2] = Math.floor((projectParams.online[0] / projectParams.online[1]) * 100);
          }
        }
      }

      if (!serverId) {
        resultMessages.push(`Всего: ${projectParams.online[0]} из ${projectParams.online[1]} (${projectParams.online[2]}%)`);
      }
    }

    if (!projectCode) {
      const allOnlineProc = Math.floor((allOnlineCount / allOnlineMax) * 100);
      resultMessages.push(`\nОнлайн всех проектов: ${allOnlineCount} из ${allOnlineMax} (${allOnlineProc}%)`);
      resultMessages.push(`Информация о сервере: /sonline [код проекта] [номер сервера]`);
      await ctx.reply(resultMessages.join('\n'), { dont_parse_links: 1 });
    } else {
      const projectList = Object.values(projects)
        .map((p) => `${p.code} = ${p.name}`)
        .join('\n');
      await SendVK.usage(ctx, `/${ctx.userdata.cmdName} [код проекта] [номер сервера]\n\n📚 Коды проектов:\n${projectList}`);
    }
  }
}

export default new SOnlineCommand();
