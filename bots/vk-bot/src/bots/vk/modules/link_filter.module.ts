import { MessageCreateEventVK } from '../events';
import { APIError, getRandomId, MessageContext } from 'vk-io';
import BaseModule from '~/structures/BaseModule';
import vk from '~/bots/vk';
import findLinkInStr from '~/helpers/findLinkInStr';
import linksService from '~/services/links.service';
import moderatorsService from '~/services/vkuser.service';
import { VK_CHAT_LOGS, VK_CHAT_USERS } from '~/envs';

class LinksFilterModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "LinksFilterModule",
                description: "Авто-модерация отправляемых ссылок в беседу пользователей"
            }
        });
    }

    async moderateLinks(context: MessageContext) {
        if (context.peerId !== VK_CHAT_USERS) {
            return;
        }

        if (!context.text) {
            return;
        }

        if (vk.isDeveloper(context.senderId)) {
            return;
        }

        const [isModer, { links, linksPrisma }] = await Promise.all([
            moderatorsService.isModerator(context.senderId),
            (async () => {
                const foundLinks = await findLinkInStr(context.text || '');
                return {
                    links: foundLinks,
                    linksPrisma: await linksService.getLinks(foundLinks)
                };
            })()
        ]);

        if (links.length > 0 && linksPrisma.length === 0) {
            if (!isModer) {
                const chatId = context.peerId - 2_000_000_000;
                const userId = context.senderId;
                const userName = context.userdata.vkName;

                try {
                    const result = await vk.client.api.messages.getByConversationMessageId({
                        peer_id: context.peerId,
                        conversation_message_ids: context.conversationMessageId
                    });

                    if (!result.items.length) {
                        return;
                    }

                    await vk.client.api.messages.delete({
                        peer_id: result.items[0].peer_id,
                        cmids: result.items[0].conversation_message_id,
                        delete_for_all: true
                    });
                } catch (err) {
                    await vk.client.api.messages.send({
                        peer_id: VK_CHAT_LOGS,
                        random_id: getRandomId(),
                        forward: JSON.stringify({
                            peer_id: context.peerId,
                            conversation_message_ids: [context.conversationMessageId],
                            is_reply: false
                        }),
                        message: `⚠ Ошибка при удалении сообщения с подозрительной ссылкой!\nПричина: ${err instanceof APIError ? err.message : '[ В консоли ]'}`
                    });
                }

                try {
                    await vk.client.api.messages.removeChatUser({
                        chat_id: chatId,
                        user_id: userId
                    });

                    await context.send(`👎 Пользователь [id${userId}|${userName}] был исключён!\nПричина: отправка запрещённых ссылок`);
                } catch (err) {
                    await vk.client.api.messages.send({
                        peer_id: VK_CHAT_LOGS,
                        random_id: getRandomId(),
                        message: `⚡ [id${userId}|${userName}] не кикнут за отправку запрещённых ссылок!\nПричина: ${err instanceof APIError ? err.message : '[ В консоли ]'}`
                    });
                }
            } else {
                await vk.client.api.messages.send({
                    peer_id: VK_CHAT_LOGS,
                    random_id: getRandomId(),
                    forward: JSON.stringify({
                        peer_id: context.peerId,
                        conversation_message_ids: [context.conversationMessageId],
                        is_reply: false
                    }),
                    message: '⁉ Модератор чата отправил подозрительную ссылку'
                });
            }
        }
    }

    override async cmd() {
        MessageCreateEventVK.addCallback(this.moderateLinks);
    }
}

export default new LinksFilterModule();
