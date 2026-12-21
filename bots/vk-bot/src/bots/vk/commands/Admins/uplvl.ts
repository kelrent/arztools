import { MessageContext, APIError, getRandomId } from 'vk-io';
import { AdminsLevel, IKeyServerList } from '~/types';
import getFullNameById from '~/helpers/getFullNameById';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import getMemberId from '~/helpers/getUserIdByScreenName';
import serversService from '~/services/servers.service';
import conferenceService from '~/services/conference.service';
import vk from '~/bots/vk';
import levelListService from '~/services/levelList.service';
import adminsService from '~/services/admins.service';

class UpLVLCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'uplvl',
        description: 'Повысить администратора'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        access: 4,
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
    if (!ctx.userdata.adminUser) {
      await SendVK.danger(ctx, 'Вы не зарегистрированы в Arizona Admins');
      return;
    }

    if (ctx.userdata.adminUser.lvl <= 0) {
      await SendVK.danger(ctx, 'Вы не являетесь администратором!');
      return;
    }

    if (!args || (!ctx.hasReplyMessage && args.length < 1)) {
      await SendVK.usage(ctx, `${ctx.userdata.cmdOnly} [@ping/nick]`);
      return;
    }

    const serverInfo = await serversService.getServer(ctx.userdata.adminUser.server);
    if (!serverInfo) {
      await SendVK.danger(ctx, `Сервер №${ctx.userdata.adminUser.server} не найден в базе данных!`);
      return;
    }

    const user = ctx.hasReplyMessage
      ? ctx.replyMessage?.senderId
      : await (async () => {
        const memberId = await getMemberId(args[0] || '');
        return memberId !== -1 ? memberId : args[0];
      })();

    const admin = await adminsService.getFindAdmin(user, Number(ctx.userdata.adminUser?.server));
    if (!admin) {
      await SendVK.danger(ctx, `Пользователь ${!isNaN(Number(user)) ? `${(await getFullNameById(Number(user))).name}` : user} не зарегистрирован в Arizona Admins`);
      return;
    }

    if (admin.accept !== 1 && admin.access <= 0) {
      await SendVK.danger(ctx, `Пользователь ${admin.nick} не активен!`);
      return;
    }

    if (ctx.userdata.adminUser.access < 8 && ctx.userdata.adminUser.access <= admin.access) {
      await SendVK.danger(ctx, 'Ваш доступ недостаточен!');
      return;
    }

    if (admin.lvl + 1 > 5) {
      await ctx.send('🐞 Дальнейшее изменение уровня администратора доступно через /setlvl!');
      return;
    }

    if (admin.lvl === 0) {
      await SendVK.danger(ctx, `Пользователь ${admin.nick} имееет 0 уровень!`);
      return;
    }

    const lvlNew = admin.lvl + 1;
    const lvlNext = admin.lvl + 2;
    const valuesVariables: { [key in string]: IKeyServerList } = {
      Обзвон: 'obzvon',
      Лидерка: 'leader',
      Восстановление: 'vosst',
      Перевод: 'perevod',
      Судья: 'judge'
    };
    const messages = {
      msg: `💚 ${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} ${ctx.userdata.adminUser.nick} повысил администратора ${admin.nick} на ${lvlNew}LVL`,
      msglog: `${ctx.userdata.adminUser.post || AdminsLevel[ctx.userdata.adminUser.lvl]} <a href="user.php?id=${ctx.userdata.adminUser.id}">${ctx.userdata.adminUser.nick}</a> установил администратору ${admin.nick} уровень "${lvlNew}" по причине "повышение (/uplvl)" (был: ${admin.lvl})`,
      secondMsg: ''
    };

    const position = await levelListService.getLevelListByName(admin.post);
    if (position || (admin.post === 'Не указано' && !admin.post)) {
      const postInfo = await levelListService.getLevelListByLevel(lvlNew);
      await adminsService.updatePost(admin.id, `${postInfo?.lvl}`);
      messages['secondMsg'] += `⚠ | Система установила администратору должность ${postInfo?.lvl}\n`;
    }

    const password: { [key in string]: number } = JSON.parse(serverInfo.lvlpass);
    const arrayInfo = JSON.parse(serverInfo[valuesVariables[admin.destination]]);
    const upArray = arrayInfo[admin.lvl + 2] ?? {
      days: 0,
      reputation: 0
    };

    await adminsService.updateInUpLvl(admin.id, {
      lvl: lvlNew,
      days: upArray.days ?? 0,
      promoted: new Date().getTime() / 1000,
      reputation: upArray.reputation ?? 0
    });

    if (lvlNew === 3) {
      const [conferenceHelpers, conferenceAdmins] = await Promise.all([conferenceService.getConferenceOnlyHelpers(admin.server), conferenceService.getConferenceAddAdminLvlUp(admin.server)]);
      if (!conferenceHelpers.length) {
        messages['secondMsg'] += '⚠️ | Не найдено бесед хелперов для исключения\n';
      }

      for (const conferenceHelper of conferenceHelpers) {
        if (conferenceHelper.admin) {
          continue;
        }

        try {
          await vk.client.api.messages.removeChatUser({
            chat_id: conferenceHelper.peer,
            member_id: admin.vkid
          });
          messages['secondMsg'] += `⚠️ | Пользователь был исключен из беседы ${conferenceHelper.name}[${conferenceHelper.peer}] (повышен на 3 лвл)\n`;
        } catch (error: any) {
          messages['secondMsg'] += `⚠️ | Пользователь не был исключен из беседы ${conferenceHelper.name}[${conferenceHelper.peer}] (${error.message})\n`;
        }
      }

      if (!conferenceAdmins.length) {
        messages['secondMsg'] += '⚠️ | Не найдено бесед для добавления при повышении на 3 LVL\n';
      }

      for (const conferenceAdmin of conferenceAdmins) {
        try {
          await vk.userBot.api.messages.addChatUser({
            chat_id: conferenceAdmin.uid,
            user_id: admin.vkid,
            visible_messages_count: 0
          });
          messages['secondMsg'] += `✅ | Успешное добавление в беседу ${conferenceAdmin.name}[${conferenceAdmin.peer}] (повышен на 3 лвл)\n`;
        } catch (error: any) {
          if (error.message.includes('user already in')) {
            messages['secondMsg'] += `✅ | Пользователь уже состоит в беседе ${conferenceAdmin.name}[${conferenceAdmin.peer}]\n`;
            continue;
          }

          messages['secondMsg'] += `⚠️ | Не удалось добавить в беседу ${conferenceAdmin.name}[${conferenceAdmin.peer}] (${error.message})\n`;
        }
      }
    }

    if (lvlNew < 5) {
      if (password[lvlNew]) {
        const reputationText = upArray.reputation === -1 ? 'сохранится текущая' : `${upArray.reputation ?? 0}`;
        const textSend = `🐣 Привет, ${admin.nick}!\n\n🥳 Поздравляю тебя с повышением на ${admin.lvl + 1}LVL\n🔐 Твой новый пароль от админки: ${password[lvlNew]}\n\n👤 Так же, у тебя установлены новые условия для повышения на ${lvlNext}LVL:\n- Необходимое репутации: ${reputationText}\n- Необходимо дней: ${upArray.days ?? 0}`;
        vk.client.api.messages
          .send({
            peer_id: admin.vkid,
            message: textSend,
            disable_mentions: true,
            random_id: getRandomId()
          })
          .catch((error: APIError) => {
            SendVK.danger(ctx, `⚠️ Не удалось отправить информацию о повышении пользователю ${admin.nick}\nПричина: ${error.message} (#${error.code})`);
          });
      }
    }

    const reputationDisplay = upArray.reputation === -1 ? 'сохранится текущая' : `${upArray.reputation}`;
    messages.secondMsg += `⚠ | Изменены условия повышения с ${lvlNew}LVL на ${lvlNext}LVL [Дней: ${upArray.days} | Репутации: ${reputationDisplay}]\n`;

    await ctx.send(messages['msg']);
    if (messages.secondMsg && messages.secondMsg !== '') {
      await ctx.send(messages['secondMsg']);
    }

    await adminsService.createLog({
      vkuser: admin.vkid,
      server: ctx.userdata.adminUser.server,
      log: messages['msglog']
    });
  }
}

export default new UpLVLCommand();
