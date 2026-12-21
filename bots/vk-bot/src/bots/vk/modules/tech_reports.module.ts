import { MessageCreateEventVK } from '../events';
import { getRandomId, MessageContext } from 'vk-io';
import { MAIN_GROUP_ID } from '~/envs';
import getFullNameById from '~/helpers/getFullNameById';
import BaseModule from '~/structures/BaseModule';
import conferenceService from '~/services/conference.service';
import SendVK from '~/structures/SendVK';
import techQuestionService from '~/services/techQuestion.service';
import adminsService from '~/services/admins.service';
import getFormatedTimeDiff from '~/helpers/getFormatedTimeDiff';
import vk from '~/bots/vk';

class TechReportsModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "TechReportsModule",
                description: "Ответы на обращения в тех. раздел"
            }
        });
    }

    async techAnswer(context: MessageContext) {
        if (context.hasReplyMessage && context.replyMessage) {
            if (context.replyMessage.text) {
                if ((context.replyMessage.text.startsWith('📨 Новое обращение №') || context.replyMessage.text.startsWith('⚙ Открытое обращение №')) && context.replyMessage.senderId === MAIN_GROUP_ID) {
                    const matched = context.replyMessage.text.match(/обращение №(\d+)\b/);
                    const id = matched ? Number(matched[1]) : undefined;
                    if (id) {
                        const conference = await conferenceService.getConference(context.peerId - 2_000_000_000);
                        if (conference && conference.tech) {
                            const techReport = await techQuestionService.getTechById(id);
                            if (!techReport) {
                                return await SendVK.warn(context, `Обращения №${id} не существует!`);
                            } else if (techReport.server !== conference.server) {
                                return await SendVK.warn(context, `Обращение №${id} не принадлежит Вашему серверу!`);
                            } else if (techReport.isClosed) {
                                return await SendVK.warn(
                                    context,
                                    `Обращение №${id} уже закрыто пользователем ${techReport.closedId !== null ? `${(await getFullNameById(techReport.closedId)).name}` : `неизвестно (${techReport.closedId})`}!`
                                );
                            }

                            await techQuestionService.updateTechById(id, {
                                isClosed: true,
                                closedId: context.senderId,
                                closedText: String(context.text)
                            });

                            let userNick = '';
                            if (!isNaN(+techReport.quested)) {
                                userNick = `@id${techReport.quested} (${(await getFullNameById(+techReport.quested)).name})`;
                            } else {
                                const find = await adminsService.getAdminByNickAndServer(`${techReport.quested}`, techReport.server);
                                if (find) {
                                    userNick = `@id${find.vkid} (${techReport.quested})`;
                                } else {
                                    userNick = techReport.quested;
                                }
                            }

                            const timeDiff = getFormatedTimeDiff(new Date(new Date(techReport.createdAt).getTime() - 10800000));
                            const result_answer = [
                                `🔐 Ответ по обращению №${techReport.id}`,
                                '',
                                `📩 Сообщение от ${userNick}:`,
                                techReport.text,
                                '',
                                `➡️ Ответ от @id${context.senderId} (${context.userdata.adminUser?.nick}):`,
                                String(context.text),
                                '',
                                `⚡ Закрыто за ${timeDiff}`
                            ].join('\n');

                            const techConfs = await conferenceService.getTechConferences(techReport.server);
                            for (const cf of techConfs) {
                                await vk.client.api.messages.send({
                                    message: result_answer,
                                    peer_id: cf.peer + 2_000_000_000,
                                    random_id: getRandomId()
                                });
                            }

                            context.reply(`⚡ Обращение №${techReport.id} успешно закрыто за ${timeDiff}`);
                        }
                    } else {
                        return await SendVK.danger(context, 'Не удалось получить ID этого обращения, попробуйте ответить через команду, а так же сообщите разработчикам!');
                    }
                }
            }
        }
    }

    override async cmd() {
        MessageCreateEventVK.addCallback(this.techAnswer);
    }
}

export default new TechReportsModule();
