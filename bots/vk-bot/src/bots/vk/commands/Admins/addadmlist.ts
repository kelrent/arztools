import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import conferenceService from '~/services/conference.service';

class AddAdmListCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'addadmlist',
        description: 'Вывод обязательных бесед администрации'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 3,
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

  protected async cmd(ctx: MessageContext): Promise<void> {
    const conferences = await conferenceService.getConferenceRequired(Number(ctx.userdata.adminUser?.server), 'addadm');

    await ctx.send({
      message: `📊 Список обязательных бесед адм. сервера №${ctx.userdata.adminUser?.server} 📊\n\n${conferences.map((conf, i) => `${i + 1}) [#${conf.id}] ${conf.name} - uID: ${conf.uid}`).join('\n')}\n📋 Общее количество бесед администраторов: ${conferences.length} шт.`,
      disable_mentions: true
    });
  }
}

export default new AddAdmListCommand();
