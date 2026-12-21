import { WallPostNewEventVK } from '../events';
import { getRandomId, WallPostContext } from 'vk-io';
import BaseModule from '~/structures/BaseModule';
import vk from '~/bots/vk';
import { VK_CHAT_USERS } from '~/envs';
import logger from '~/logger';

class WallPostModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "WallPostModule",
                description: "Оповещение о новом посте в группе"
            }
        });
    }

    async newWallPost(context: WallPostContext) {
        const hours = new Date().getHours();
        const ping = hours >= 22 || hours < 7 ? '@online' : '@all';

        try {
            await vk.client.api.messages.send({
                message: `👀 ${ping}, новый пост в группе!`,
                attachment: `wall${context.wall.ownerId}_${context.wall.id}`,
                peer_id: VK_CHAT_USERS,
                random_id: getRandomId()
            });
            logger.success('Новый пост отправлен в президиум');
        } catch (error) {
            logger.error('Ошибка отправки нового поста в президиум:', error);
        }
    }

    override async cmd() {
        WallPostNewEventVK.addCallback(this.newWallPost);
    }
}

export default new WallPostModule();
