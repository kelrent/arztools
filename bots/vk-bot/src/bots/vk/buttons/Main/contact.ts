import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import buildMessageAsHTML from '~/helpers/buildMessageAsHTML';
import { LINKS } from '~/constants';

class BugReportButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'contact', description: 'Связь с разработчиками' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Main',
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    ctx.reply(
      buildMessageAsHTML(
        `💡 Задать вопрос, предложить идею или сообщить о проблеме можно в нашем <a href="${LINKS.discordServer}">официальном Discord-сервере</a> или написать напрямую разработчику в <a href="https://vk.me/cosui">личные сообщения</a>`
      )
    );
  }
}

export default new BugReportButton();
