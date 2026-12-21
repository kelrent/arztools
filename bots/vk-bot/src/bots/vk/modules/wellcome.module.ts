import { ChatInviteUserAnyEventVK } from '../events';
import { getRandomId, MessageContext } from 'vk-io';
import pingUser from '~/helpers/pingUser';
import BaseModule from '~/structures/BaseModule';
import { MAIN_GROUP_ID, USER_BOT_ID } from '~/envs';
import conferenceService from '~/services/conference.service';
import { getServerInfo } from '~/constants';
import muteUserVK from '~/helpers/muteUserVK';
import adminsService from '~/services/admins.service';

class WellcomeModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "WellcomeModule",
                description: "Приветствие при вступлении в беседу"
            }
        });
    }

    async welcomeMessage(context: MessageContext) {
        const joinedMember = context.eventMemberId ?? context.senderId;
        if (joinedMember <= 0) {
            return;
        }

        const chat_id = context.peerId - 2_000_000_000;

        if (joinedMember === MAIN_GROUP_ID) {
            const alert = [
                `👋 Здравствуйте! Я официальный бот проекта @arztools (Arizona Tools)`,
                ``,
                `Рекомендую сделать меня администратором беседы, а так же добавить @id${USER_BOT_ID} (дополнительного бота) командой /addroot либо вручную, чтобы открыть доступ к моему полному функционалу`,
                ``,
                `Номер этой беседы: ${chat_id}`
            ];

            await context.send({
                message: alert.join('\n'),
                disable_mentions: true
            });
        } else if (joinedMember === USER_BOT_ID) {
            const pingMember = await pingUser(joinedMember);
            await context.send({
                message: `🤖 Приветствую, ${pingMember}!`,
                payload: JSON.stringify({
                    cfreg_chat_id: context.peerId - 2_000_000_000
                }),
                random_id: getRandomId()
            });
        } else {
            const conference = await conferenceService.getConference(chat_id);
            if (conference) {
                if (conference.readonly) {
                    const muteResult = await muteUserVK(context.peerId, joinedMember);
                    if (!muteResult.success) {
                        context.send(`🛑 Не удалось выдать мут! Причина: ${muteResult.error}`);
                    }
                }

                if (conference.sayhello) {
                    const adminUser = await adminsService.getAdminByVkId(joinedMember);
                    if (adminUser) {
                        const pingMember = await pingUser(joinedMember, adminUser.nick);
                        const serverName = await getServerInfo(adminUser.server).then((res) => res?.shortName || "Неизвестный сервер");
                        await context.send(`👋 Приветствую, ${pingMember} [${adminUser.lvl} LVL | ${serverName}]`);
                        return;
                    }

                    const pingMember = await pingUser(joinedMember);
                    await context.send(`👋 Приветствую, ${pingMember}`);
                }
            }
        }
    }

    override async cmd() {
        ChatInviteUserAnyEventVK.addCallback(this.welcomeMessage);
    }
}

export default new WellcomeModule();
