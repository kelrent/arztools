import { KeyboardBuilder, MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';

class MyOnlineCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'myonline', description: 'Посмотреть свой онлайн (устарела)' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 1,
        typeAccess: 'admins',
        aliases: [],
        devOnly: false,
        category: 'Admins',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false,
        logsCommand: true
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    await ctx.send(
      '🧠 | Команда больше недоступна, используйте: /week - Посмотреть онлайн за текущую неделю (с понедельника по воскресенье)',
      {
        keyboard: new KeyboardBuilder().inline().textButton({
          label: `/week`,
          color: 'positive'
        })
      }
    );
  }
}

export default new MyOnlineCommand();
