import { MessageContext } from 'vk-io';
import { START_TIME } from '~/envs';
import BaseCommand from '~/structures/BaseCommand';
import gitService from '~/services/git.service';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';
import vk from '~/bots/vk';

class PingCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'ping', description: 'Проверить работоспособность бота' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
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

  private formatDate(date: Date): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }

  private calculateUptime(): string {
    const now = Date.now();
    const uptimeMs = now - START_TIME.getTime();
    const uptimeSeconds = Math.floor(uptimeMs / 1000);
    const hours = Math.floor(uptimeSeconds / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    return `${hours}ч, ${minutes}мин`;
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const uptime = this.calculateUptime();
    let message = ['✅ <b>Бот работает</b>', ''];

    try {
      const latest = await gitService.getLastCommit();
      const branch = await gitService.getBranch();
      if (latest && branch) {
        const buildDate = new Date(latest.date);
        message.push(`🏷️ Сборка: ${branch}_${latest.hashShort} (от ${this.formatDate(buildDate)})`);
      } else {
        message.push('🏷️ Сборка: Неизвестно');
      }
    } catch {
      message.push('🏷️ Сборка: Неизвестно');
    }

    const startTime = Date.now();
    await vk.client.api.messages.markAsRead({}).catch(() => { });
    const pingTime = Date.now() - startTime;

    message.push(`⏱️ Задержка VK: ${pingTime}мс`);
    message.push(`⏳ Время работы: ${uptime}`);
    message.push('');
    message.push('🔗 Связь с разработчиком: @cosui');
    await ctx.reply(buildMessageAsHTML(message.join('\n')));
  }
}

export default new PingCommand();
