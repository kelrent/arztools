import { MessageCreateEventVK } from '../events';
import { MessageContext } from 'vk-io';
import pingUser from '~/helpers/pingUser';
import BaseModule from '~/structures/BaseModule';
import vk from '~/bots/vk';
import uncapitalizeFirstLetter from '~/helpers/uncapitalizeFirstLetter';
import authService from '~/services/auth.service';
import toolsService from '~/services/tools.service';
import serversService from '~/services/servers.service';
import SendVK from '~/structures/SendVK';

class WhoModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "WhoModule",
                description: "Отображение ника и сервера игрока по ответу на сообщение"
            }
        });
    }

    async whoMessage(context: MessageContext) {
        let whoId: number;

        if (context.hasReplyMessage && context.text?.toLowerCase() === 'кто') {
            whoId = Number(context.replyMessage?.senderId);
        } else if (context.text?.toLowerCase() === 'кто я') {
            whoId = Number(context.senderId);
        } else {
            return;
        }

        if (whoId < 0) {
            return context.send(`🛖 Сообщество - ${await pingUser(whoId)}`);
        }

        const dev = vk.developers[whoId];
        if (dev !== undefined) {
            return context.send(`${dev.icon} ${dev.name} — ${uncapitalizeFirstLetter(dev.text)}`);
        }

        const authUser = await authService.getUserByVkId(whoId);
        if (authUser) {
            const getUser = await toolsService.getUserInfo(authUser.id);
            if (getUser.nick !== null && getUser.server !== -1) {
                const server_name = await serversService.getFullServerName(getUser.server);
                return context.send(`😎 ${getUser.nick} [${getUser?.lvl} LVL] — ${server_name}`);
            }
        }

        return SendVK.warn(context, 'Не пользователь Arizona Tools');
    }

    override async cmd() {
        MessageCreateEventVK.addCallback(this.whoMessage);
    }
}

export default new WhoModule();
