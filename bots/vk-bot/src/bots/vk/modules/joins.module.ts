import BaseModule from "~/structures/BaseModule";
import { APIError, MessageContext } from "vk-io";
import { VK_CHAT_ADMINS, VK_CHAT_GOSDUMA, VK_CHAT_PARLAMENT } from "~/envs";
import { ChatInviteUserAnyEventVK } from "../events";
import vkuserService from "~/services/vkuser.service";
import authService from "~/services/auth.service";
import toolsService from "~/services/tools.service";
import SendVK from "~/structures/SendVK";
import adminsService from "~/services/admins.service";
import vk from "~/bots/vk";
import conferenceService from "~/services/conference.service";
import pingUser from "~/helpers/pingUser";

class JoinsModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "JoinsModule",
                description: "Проверка доступов при входе в беседу"
            }
        });
    }

    async joinsController(context: MessageContext) {
        const joinedMember = context.eventMemberId ?? context.senderId;

        if (vk.isDeveloper(joinedMember)) {
            return;
        }

        if ([VK_CHAT_PARLAMENT, VK_CHAT_GOSDUMA].includes(context.peerId)) {
            let do_kick = false;

            const isModerator = await vkuserService.isModerator(joinedMember);
            if (isModerator) {
                return;
            }

            const authUser = await authService.getUserByVkId(joinedMember);
            if (!authUser) {
                do_kick = true;
            } else {
                const toolsUser = await toolsService.getDetailInfoUser(authUser.id);

                if (!toolsUser) {
                    do_kick = true;
                } else {
                    const is_arizona = context.peerId === VK_CHAT_PARLAMENT && toolsUser.server >= 0 && toolsUser.server < 500;
                    const is_rodina = context.peerId === VK_CHAT_GOSDUMA && toolsUser.server >= 500 && toolsUser.server < 1000;
                    if (!is_arizona && !is_rodina) {
                        do_kick = true;
                    }
                }
            }

            if (do_kick) {
                const projectName = context.peerId === VK_CHAT_PARLAMENT ? 'Arizona Role Play' : 'Rodina Role Play';
                const message = `В данной беседе могут находится только действующие администраторы ${projectName}, использующие Arizona Tools`;
                SendVK.warn(context, message);

                const chat_id = context.peerId - 2_000_000_000;
                await vk.client.api.messages.removeChatUser({ chat_id, user_id: joinedMember }).catch((err: APIError) => {
                    context.send(`⚠️ Не удалось исключить пользователя. Причина: ${err.message}`);
                });
            }

            return;
        }

        if (context.peerId === VK_CHAT_ADMINS) {
            const admin = await adminsService.getAdminByVkIdAndActive(joinedMember);
            if (!admin || admin.access < 6) {
                SendVK.warn(context, `Ваш уровень доступа (${admin.access || -1}) не позволяет находиться в этой беседе!`);

                const chat_id = context.peerId - 2_000_000_000;
                await vk.client.api.messages.removeChatUser({ chat_id, user_id: joinedMember }).catch((err: APIError) => {
                    context.send(`⚠️ Не удалось исключить пользователя. Причина: ${err.message}`);
                });
                return;
            }
        }

        const adminConf = await conferenceService.getConference(context.peerId - 2_000_000_000);
        if (adminConf && adminConf.access > 0) {
            const user = await adminsService.getAdminByVkId(joinedMember);
            if (user && user.server === adminConf.server) {
                if (user.access < adminConf.access) {
                    const pingMember = await pingUser(joinedMember, undefined, 'Dat');
                    await adminsService.updateAccess(user.id, adminConf.access);
                    await context.send({
                        message: `⏫ Пользователю ${pingMember} автоматически повышен уровень доступа до ${adminConf.access} (был: ${user.access}) исходя из настроек беседы!`,
                        disable_mentions: true
                    });
                }
            }
        }
    }

    override async cmd() {
        ChatInviteUserAnyEventVK.addCallback(this.joinsController);
    }
}

export default new JoinsModule();
