import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import techadminsService from '~/services/techadmins.service';
import pingUser from '~/helpers/pingUser';
import isDiscordIDValid from '~/helpers/isDiscordIDValid';

class TechDsCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'techds', description: 'Изменить Discord ID администратору тех. раздела' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 3,
        typeAccess: 'tech',
        aliases: ['texds'],
        devOnly: false,
        category: 'Tech',
        canUseInDirect: true,
        canUseInChats: true,
        cooldown: 5,
        disabled: false
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!args || args.length < 2) {
      await SendVK.usage(ctx, `${ctx.userdata.sign}${ctx.userdata.cmdName} [link/@ping] [discordId (или 0)]`);
      return;
    }

    const user = await getMemberId(args[0] || '');
    if (user === -1) {
      await SendVK.danger(ctx, 'Пользователь не найден, либо ссылка неверная');
      return;
    }

    const discordId = args[1] === '0' ? null : args[1];
    if (discordId && !isDiscordIDValid(discordId)) {
      await SendVK.danger(ctx, 'Укажите корректный ID профиля Discord или 0 чтобы сбросить его!');
      return;
    }

    const userTech = await techadminsService.getTechAdminByVkID(user);
    if (!userTech || userTech.access <= 0) {
      await SendVK.danger(ctx, 'Указанный пользователь не является тех. администратором');
      return;
    }

    const ping = await pingUser(user, (userTech.nickname ?? 'Без ника') + ` (S: ${userTech.server})`);

    if (discordId === null) {
      if (userTech.discordId === null) {
        await SendVK.danger(ctx, 'У указанного администратора и так не привязан Discord');
        return;
      }

      await techadminsService.updateDiscordId(userTech.id, null);
      await SendVK.success(ctx, `Discord (ID-${userTech.discordId}) успешно отвязан от профиля ${ping}`);
      return;
    }

    const existedUser = await techadminsService.getAdminByDiscordID(discordId);
    if (existedUser) {
      if (existedUser.vkId !== user) {
        await SendVK.danger(ctx, 'Данный ID профиля Discord уже привязан к другому тех. администратору');
      } else {
        await SendVK.danger(ctx, 'Новый ID профиля Discord должен отличаться от старого');
      }

      return;
    }

    await techadminsService.updateDiscordId(userTech.id, discordId);
    await SendVK.success(ctx, `Discord (ID-${discordId}) успешно привязан к профилю ${ping}`);
  }
}

export default new TechDsCommand();
