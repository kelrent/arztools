import { KeyboardBuilder, MessageContext } from 'vk-io';
import { AdminsLevel, IAdminUser } from '~/types';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import adminsService from '~/services/admins.service';
import pingUser from '~/helpers/pingUser';

class RecoveryCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'recovery',
        description: 'Восстановить снятого админа'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 6,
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

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const adminSender = ctx.userdata.adminUser!;

    const memberId = await getMemberId(args[0] || '');
    if (memberId === -1) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [ссылка/@ping]`);
      return;
    }

    const pingMember = await pingUser(memberId);
    const adminMember = await adminsService.getAdminByVkId(memberId);
    if (!adminMember) {
      await SendVK.danger(ctx, `Пользователь ${pingMember} не зарегистрирован в Arizona Admins`);
      return;
    }

    if (adminMember.server !== adminSender.server && adminSender.access < 8) {
      await SendVK.danger(ctx, `Вы не можете восстановить этого пользователя!`);
      return;
    }

    if (adminMember.access > 0) {
      await SendVK.danger(
        ctx,
        `Этот администратор уже активен, его ур. доступа: №${adminMember.access}`,
        {
          keyboard: new KeyboardBuilder().inline().textButton({
            label: `/find @id${adminMember.vkid}`,
            color: 'secondary'
          })
        }
      );
      return;
    }

    await adminsService.updateAdmin(adminMember.id, {
      access: 1,
      accept: 1,
      registration: 1
    } as IAdminUser);

    await adminsService.createLog({
      server: adminMember.server,
      vkuser: adminMember.vkid,
      log: `${adminSender.post || AdminsLevel[adminSender.lvl]} <a href="user.php?id=${adminSender.id}">${adminSender.nick}</a> восстановил (/recovery) администратора <a href="user.php?id=${adminMember.id}">${adminMember.nick}</a>`
    });

    await ctx.send(
      [
        `✅ Пользователь ${pingMember} был восстановлен на пост администратора!`,
        ``,
        `- Ник: ${adminMember.nick}`,
        `- Уровень: ${adminMember.lvl}`,
        ``,
        `⚡ Обратите внимание: пользователю назначен 1 уровень доступа, если до снятия у него был другой - установите его вручную (/setdostup)`
      ].join('\n'),
      {
        keyboard: new KeyboardBuilder().inline().textButton({
          label: `/find @id${adminMember.vkid}`,
          color: 'secondary'
        })
      }
    );
  }
}

export default new RecoveryCommand();
