import { MessageContext } from 'vk-io';
import { LINKS_PROJECTS } from '~/constants';
import { IResponseProjectInfo } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import noop from '~/helpers/noop';

class VerCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'ver', description: 'Информция по актуальной версии Arizona Tools' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInChats: true,
        canUseInDirect: true,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    const texts = [];

    for (const projectName in LINKS_PROJECTS) {
      const url = String(LINKS_PROJECTS[projectName as keyof typeof LINKS_PROJECTS]);
      const response: IResponseProjectInfo = await fetch(url)
        .then((res) => res.json())
        .catch(noop);
      if (!response) {
        texts.push(`⚠ Не удалось получить ответ от сайта!\nURL: ${url}`);
      }

      const { latest, version, changes } = response;

      const asnwer = [`Название проекта: ${projectName}\n🏷 Название версии: ${version}\n🔢 Номер версии: ${latest}\n📰 Список изменений: (${changes.length})`];

      if (changes.length > 0) {
        asnwer.push(changes.map((change) => `• ${change}`).join('\n'));
      }

      texts.push(...asnwer);
    }
    await ctx.send(texts.join('\n\n'));
  }
}

export default new VerCommand();
