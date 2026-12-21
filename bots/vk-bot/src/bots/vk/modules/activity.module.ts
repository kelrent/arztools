import BaseModule from "~/structures/BaseModule";
import { MessageCreateEventVK } from "../events";
import { MessageContext } from "vk-io";
import { VK_CHAT_LOGS, VK_CHAT_USERS } from "~/envs";
import vkuserService from "~/services/vkuser.service";
import pingUser from "~/helpers/pingUser";
import toolsBadge from "~/helpers/toolsBadge";
import plural from "~/helpers/plural";

class ActivityModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "ActivityModule",
                description: "Система баллов за актив в беседе пользователей"
            }
        });
    }

    async activityWatcher(context: MessageContext) {
        if (context.peerId !== VK_CHAT_USERS) {
            return;
        }

        if (context.text?.startsWith('/')) {
            return;
        }

        const now = Date.now();
        const botUser = context.userdata.botUser;

        if (!botUser) {
            vkuserService.createUser(context.senderId, {
                last: now,
                count: vkuserService.countPerMin
            });
        } else {
            if (now - botUser.lastMessage.getTime() < 60_000) {
                return;
            }

            const newCount = botUser.score + vkuserService.countPerMin;
            await vkuserService.updateUserActivity(context.senderId, {
                last: now,
                count: newCount
            });

            if (newCount >= vkuserService.countNeed && !botUser.isBadgeReceived) {
                await context.send(
                    `💬 ${await pingUser(context.senderId)}, ты набираешь ${plural(newCount, 'балл', 'балла', 'баллов', true)} общения и получаешь специальный значок «Душа компании» (🍕) себе в профиль!`
                );

                const result = await toolsBadge('add', context.senderId, 15);
                await vkuserService.updateUserActivityReceived(context.senderId, true);
                if (result === -1) {
                    await context.send({
                        message: `😰 Не удалось выдать значок «Душа компании» пользователю ${await pingUser(context.senderId)}`,
                        peer_id: VK_CHAT_LOGS
                    });
                }
            }
        }
    }

    override async cmd() {
        MessageCreateEventVK.addCallback(this.activityWatcher);
    }
}

export default new ActivityModule();
