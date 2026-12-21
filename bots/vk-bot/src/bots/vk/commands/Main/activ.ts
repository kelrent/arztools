import { MessageContext } from 'vk-io';
import { VK_CHAT_USERS } from '~/envs';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import userService from '~/services/vkuser.service';
import getFullNameById from '~/helpers/getFullNameById';
import getMemberId from '~/helpers/getUserIdByScreenName';
import plural from '~/helpers/plural';

class AcitvCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'activ', description: 'Активность пользователя' },
      beforeExecute: [],
      settings: {
        chatsId: [VK_CHAT_USERS],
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const activity = await userService.getActivityUsers();
    const memberId = ctx.hasReplyMessage ? ctx.replyMessage?.senderId : !args[0] ? ctx.senderId : args[0].toLowerCase() === 'top' ? -1 : await getMemberId(args[0] || '');

    if (args[0]?.toLowerCase() === 'top') {
      const topUsers = await Promise.all(
        activity.slice(0, 10).map(async (user, i) => {
          const userName = (await getFullNameById(user.vkId)).name;
          return `${i + 1}) ${userName} - ${user.score} ${plural(user.score, 'балл', 'балла', 'баллов')}`;
        })
      );
      await ctx.reply(`📊 Топ 10 активных участников беседы:\n\n${topUsers.join('\n')}\n\n💛 /activ [@link / reply] — узнать активность`);
      return;
    } else {
      const { name } = await getFullNameById(Number(memberId));
      const findUser = activity.findIndex((user) => user.vkId === memberId);
      if (findUser === -1 && memberId === ctx.senderId) {
        await SendVK.danger(ctx, 'Вы ещё ничего не писали в этой беседе!');
        return;
      } else if (findUser === -1) {
        await SendVK.danger(ctx, `[id${memberId}|${name}] ещё ничего не писал в этой беседе!`);
        return;
      }

      const messages = [`Пользователь: ${name}`, `📊 Количество баллов: ${activity[findUser].score}`, `🏆 Место: ${findUser === 0 ? 1 : findUser} из ${activity.length}`];
      if (memberId != ctx.senderId) {
        await ctx.reply(messages.join('\n'));
      } else {
        messages.push(`\n⌚ За каждую минуту общения в беседе вы получаете ${plural(userService.countPerMin, 'балл', 'балла', 'баллов', true)}`);
        messages.push('💛 Используйте "/activ top" чтобы узнать топ активных участников');
        if (activity[findUser].score < userService.countNeed) {
          messages.push(`💪 При достижении ${plural(userService.countNeed, 'балла', 'баллов', 'баллов', true)} вы получите специальный значок (🍕) в профиль тулса!`);
        }

        await ctx.send(messages.join('\n'));
      }
    }
  }
}

export default new AcitvCommand();
