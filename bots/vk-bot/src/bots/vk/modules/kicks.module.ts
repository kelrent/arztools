import BaseModule from "~/structures/BaseModule";
import { MessageContext } from "vk-io";
import { VK_CHAT_ADMINS, VK_CHAT_GOSDUMA, VK_CHAT_PARLAMENT } from "~/envs";
import { ChatKickUserEventVK } from "../events";
import techadminsService from "~/services/techadmins.service";
import adminConfsService from "~/services/conference.service";
import vk from "~/bots/vk";
import logger from "~/logger";

class KicksModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "KicksModule",
                description: "Авто-кик из специальных бесед, если пользователь вышел сам"
            }
        });
    }

    async kicksController(context: MessageContext) {
        const kickerId = context.senderId;
        const memberId = context.eventMemberId;

        if (kickerId !== memberId || kickerId <= 0) {
            return;
        }

        let do_kick = false;
        const chat_id = context.peerId - 2_000_000_000;

        if ([VK_CHAT_PARLAMENT, VK_CHAT_GOSDUMA, VK_CHAT_ADMINS].includes(context.peerId)) {
            do_kick = true;
        } else {
            const confs = await techadminsService.getAllConferences();
            if (confs && confs.find((el) => el.peerId === context.peerId)) {
                // Обработка через ./tech_kick.module.ts
                return;
            }

            const conference = await adminConfsService.getConference(chat_id);
            if (conference && conference.kick) {
                do_kick = true;
            }
        }

        if (do_kick) {
            await vk.client.api.messages.removeChatUser({ chat_id, member_id: memberId }).catch((err) => {
                logger.warn(`Не удалось исключить пользователя @id${memberId} из чата #${chat_id}:`, err);
            });
        }
    }

    override async cmd() {
        ChatKickUserEventVK.addCallback(this.kicksController);
    }
}

export default new KicksModule();
