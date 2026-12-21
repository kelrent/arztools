import BaseModule from "~/structures/BaseModule";
import techadminsService from "~/services/techadmins.service";
import vk from "~/bots/vk";
import pingUser from "~/helpers/pingUser";
import { APIError, MessageContext } from "vk-io";
import { USER_BOT_ID } from "~/envs";
import { ChatInviteUserAnyEventVK } from "../events";
import isAdmin from "~/helpers/isAdmin";

class TechJoinModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "TechJoinModule",
                description: "Проверка доступов тех. раздела при входе в беседу"
            }
        });
    }

    async joinController(context: MessageContext) {
        const joinedMember = context.eventMemberId ?? context.senderId;

        if (joinedMember === USER_BOT_ID || joinedMember < 0 || vk.isDeveloper(joinedMember)) {
            return;
        }

        const confs = await techadminsService.getAllConferences();
        if (!confs || !confs.find((el) => el.peerId === context.peerId)) {
            return;
        }

        const pingMember = await pingUser(joinedMember);
        const techUser = await techadminsService.getTechAdminByVkID(joinedMember);

        if (!techUser || techUser.access === 0) {
            const message = await context.send(`‼️ Пользователь ${pingMember} не имеет доступа к тех. разделу. В целях безопасности он будет автоматически кикнут через одну минуту. Чтобы этого не произошло, выдайте ему доступ или назначьте администратором беседы!`);

            setTimeout(async () => {
                const techCheck = await techadminsService.getTechAdminByVkID(joinedMember);
                const adminCheck = await isAdmin(joinedMember, context.peerId);

                if ((!techCheck || techCheck.access === 0) && !adminCheck) {
                    const chatId = context.peerId - 2_000_000_000;
                    await vk.client.api.messages.removeChatUser({ chat_id: chatId, user_id: joinedMember })
                        .catch((err: APIError) => {
                            message.reply(`⚠️ Не удалось исключить пользователя ${pingMember} в целях безопасности. Причина: ${err.message}`);
                            return 0;
                        })
                        .then((res) => {
                            if (res === 1) {
                                message.reply(`✅ Пользователь ${pingMember} автоматически кикнут в целях безопасности`);
                            }
                        });
                } else {
                    message.editMessage({ message: `✅ Пользователь ${pingMember} получил права находиться в этой беседе` }).catch(() => { });
                }
            }, 59_000);
        }
    }

    override async cmd() {
        ChatInviteUserAnyEventVK.addCallback(this.joinController);
    }
}

export default new TechJoinModule();
