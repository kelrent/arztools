import { exec as execCallback } from 'child_process';
import { promisify } from 'util';
import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import logger from '~/logger';

const exec = promisify(execCallback);

interface ExecResults {
  mem: string;
  usmem: string;
  prmem: string;
  storage: string;
  core: string;
  la: number[];
  uptime: string;
  php: string;
}

class SrvntCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'srvnt', description: 'Статистика хостинга' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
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

  protected async cmd(ctx: MessageContext): Promise<void> {
    const initialMessage = '🕑 | Запрос на получение информации о сервере. Сообщение будет отредактировано!';
    const message = await ctx.send(initialMessage);

    try {
      const execCommands: Record<keyof ExecResults, string> = {
        mem: "free -m | awk '/Mem/{print $2}'",
        usmem: "free -m | awk '/Mem/{print $3}'",
        prmem: 'free -m | awk \'NR==2{printf "%.2f%%", $3*100/$2 }\'',
        storage: 'df -m | awk \'$NF=="/" { printf "%s / %sMB", $3, $2 }\'',
        core: 'top -bn1 | grep load | awk \'{printf "%.2f%%", $(NF-2)}\'',
        la: "uptime | awk -F 'load average:' '{ print $2 }'",
        uptime: 'uptime -p',
        php: 'pgrep -c php'
      };

      const execResults = await Promise.all(
        Object.entries(execCommands).map(async ([key, command]) => {
          try {
            const { stdout } = await exec(command);
            return {
              key,
              value: key === 'la' ? stdout.trim().split(', ').map(Number) : stdout.trim()
            };
          } catch (err) {
            logger.error(`Ошибка при выполнении команды ${key}:`, err);
            return { key, value: key === 'la' ? [] : 'N/A' };
          }
        })
      );

      const stats: ExecResults = execResults.reduce((acc, { key, value }) => {
        acc[key as keyof ExecResults] = value as string & number[];
        return acc;
      }, {} as ExecResults);

      await new Promise((resolve) => setTimeout(resolve, 500));

      const memoryStatus = parseInt(stats.usmem, 10) < 12000 ? '✅' : parseInt(stats.usmem, 10) < 20000 ? '⚠️' : '⛔';
      const loadStatuses = stats.la.map((load) => (load < 2 ? '✅' : load < 6 ? '⚠️' : '⛔'));

      const responseMessage = `🛠️ Серверная статистика:
            
- Диск: ${stats.storage}
- Используется ОЗУ: ${stats.usmem} / ${stats.mem}MB
- Состояние ОЗУ: ${stats.prmem} -> ${memoryStatus}
- Процессор нагружен на ${stats.core}
- Аптайм: ${stats.uptime.replace('up ', '').replace(',', '')}

Средняя нагрузка:
- 1 min: ${((stats.la[0] * 100) / 12).toFixed(2)}% / 100% -> ${loadStatuses[0]}
- 5 min: ${((stats.la[1] * 100) / 12).toFixed(2)}% / 100% -> ${loadStatuses[1]}
- 15 min: ${((stats.la[2] * 100) / 12).toFixed(2)}% / 100% -> ${loadStatuses[2]}

Количество процессов:
- PHP: ${stats.php}`;

      await message.editMessage({ message: responseMessage });
    } catch (error) {
      logger.error('Ошибка при получении информации о сервере:', error);
      await message.editMessage({
        message: '❌ | Произошла ошибка при получении информации о сервере!'
      });
    }
  }
}

export default new SrvntCommand();
