import { GroupJoinEventVK } from '../events';
import { getRandomId, GroupMemberContext } from 'vk-io';
import BaseModule from '~/structures/BaseModule';
import vk from '~/bots/vk';
import { MAIN_GROUP_ID, VK_CHAT_USERS } from '~/envs';
import recordsService from '~/services/records.service';
import logger from '~/logger';
import pingUser from '~/helpers/pingUser';

class JoinGroupModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: 'JoinGroupModule',
                description: 'Отслеживание новых подписчиков в группе'
            }
        });
    }

    async membersRecordController(context: GroupMemberContext) {
        try {
            const record = await recordsService.getRecords();
            if (!record) {
                return;
            }

            const newCount = await vk.client.api.groups.getMembers({ group_id: Math.abs(MAIN_GROUP_ID) })
                .then((res) => res.count)
                .catch((err) => {
                    logger.error(err);
                    return -1;
                });

            if (newCount > record.count && newCount % 100 === 0) {
                await vk.client.api.messages.send({
                    disable_mentions: 1,
                    peer_id: VK_CHAT_USERS,
                    random_id: getRandomId(),
                    message: [
                        `🥳 Количество участников в группе: ${newCount}`,
                        `👉 Последний вступивший: ${await pingUser(context.userId)}`
                    ].join("\n")
                });
            }
        } catch (error) {
            logger.error('Не удалось проверить рекорд подписчиков в группе:', error);
        }
    }

    override async cmd() {
        GroupJoinEventVK.addCallback(this.membersRecordController);
    }
}

export default new JoinGroupModule();
