import BaseModule from "~/structures/BaseModule";
import techadminsService from "~/services/techadmins.service";
import vk from "~/bots/vk";
import logger from "~/logger";
import pingUser from "~/helpers/pingUser";
import { APIError, getRandomId, IMessageContextSendOptions, KeyboardBuilder, MessageContext } from "vk-io";
import { USER_BOT_ID, VK_CHAT_TECH_ASSIST } from "~/envs";
import { ChatKickUserEventVK } from "../events";

class TechKickModule extends BaseModule {
    constructor() {
        super({
            data: {
                name: "TechKickModule",
                description: "Контроль доступов тех. раздела при выходе/киках из бесед"
            }
        });
    }

    async kickController(context: MessageContext) {
        const kickerId = context.senderId;
        const memberId = context.eventMemberId;

        if (!memberId) {
            return;
        }

        if (kickerId === USER_BOT_ID || kickerId <= 0 || memberId <= 0) {
            return;
        }

        const confs = await techadminsService.getAllConferences();
        if (!confs || !confs.find((el) => el.peerId === context.peerId)) {
            return;
        }

        const techMember = await techadminsService.getTechAdminByVkID(memberId);
        const log: string[] = [];

        if (techMember) {
            try {
                if (techMember.access === 0) {
                    log.push(`✅ У пользователя не было доступа`);
                } else {
                    await techadminsService.updateAdminByVkID(techMember.vkId, { access: 0 });
                    log.push(`✅ Уровень доступа понижен с ${techMember.access} до 0`);
                }
            } catch {
                log.push(`‼️ Не удалось понизить уровень доступа с ${techMember.access} до 0`);
            }
        } else {
            log.push(`❔ Пользователь не был техническим администратором`);
        }

        let nonExistsConfs = 0;
        for (const conf of confs) {
            const chat_id = conf.peerId - 2_000_000_000;
            await vk.client.api.messages.removeChatUser({ chat_id, user_id: memberId })
                .catch((err: APIError) => {
                    // Любая ошибка кроме "Пользователь не состоял в беседе"
                    if (err.code === 935) {
                        nonExistsConfs++;
                    } else {
                        log.push(`⚠️ Беседа "${conf.name ?? 'N/D'}" (ID: ${chat_id}): ${err.message}`);
                    }

                    return 0;
                })
                .then((res) => {
                    if (res === 1) {
                        log.push(`✅ Кикнут из беседы: "${conf.name ?? 'N/D'}" (ID: ${chat_id})`);
                    }
                });
        }

        if (nonExistsConfs > 0) {
            log.push(`✅ Больше не состоял ни в каких беседах`);
        }

        if (techMember && techMember.email) {
            const sheetsAdmins = await techadminsService.findSheets();

            const { gdrive } = await import('~/structures/GoogleAPI');
            const sheets = await gdrive.listSheetsWithAccessBySheetsIDs(sheetsAdmins.map((el) => el.sheetId));

            if (sheets.length === 0) {
                log.push(`✅ Пользователь не состоял в таблицах`);
            } else {
                for (const sheet of sheets) {
                    try {
                        await gdrive.revokeAccess(sheet.id!, techMember.email);
                        log.push(`✅ Удалён с таблицы "${sheet.name ?? 'N/D'}" (ID: ${sheet.id ?? 'N/D'})`);
                    } catch {
                        log.push(`⚠️ Не удалось удалить с таблицы "${sheet.name ?? 'N/D'}" (ID: ${sheet.id ?? 'N/D'})`);
                    }
                }
            }
        } else {
            log.push(`✅ Пользователь не имел привязанной почты`);
        }

        let actionType = 'самостоятельно вышел из беседы';
        if (kickerId !== memberId) {
            const techKicker = await techadminsService.getTechAdminByVkID(kickerId);

            let pingKicker: string;
            if (techKicker) {
                pingKicker = await pingUser(memberId, `${techKicker.nickname} (S: ${techKicker.server} | D: ${techKicker.access})`);
            } else {
                pingKicker = await pingUser(memberId, undefined, 'Ins') + ' [не тех. администратор]';
            }

            actionType = `был кикнут из беседы пользователем ${pingKicker}`;
        }

        const alert_data: IMessageContextSendOptions = {};

        if (techMember) {
            const post = techMember.post ?? 'Администратор';
            const ping = await pingUser(memberId, `${techMember.nickname} (S: ${techMember.server} | D: ${techMember.access})`);

            alert_data.message = [
                `🔔 [Тех. Раздел] ${post} ${ping} ${actionType}`,
                ``,
                `Лог действий:`,
                ...log,
                ``,
                '\n\n💡 Вы можете восстановить его, нажав кнопку ниже'
            ].join("\n");

            alert_data.keyboard = new KeyboardBuilder().inline().textButton({
                label: `/maketech @id${context.eventMemberId} ${techMember.nickname} ${techMember.access} ${techMember.server}`,
                color: 'secondary'
            });
        } else {
            const ping = await pingUser(memberId);
            alert_data.message = [
                `🔔 [Тех. Раздел] Неизвестный ${ping} ${actionType}`,
                ``,
                `Лог действий:`,
                ...log
            ].join("\n");
        }

        await context.send({
            peer_id: VK_CHAT_TECH_ASSIST,
            random_id: getRandomId(),
            ...alert_data
        }).catch(logger.error);

        const staffMembers = await techadminsService.getTechAdminsByAccess(8);
        for (const member of staffMembers) {
            await vk.client.api.messages.send({
                peer_id: member.vkId,
                random_id: getRandomId(),
                ...alert_data
            }).catch(logger.error);
        }

        logger.info(`User @id${memberId} left/kicked from chat ${context.peerId}`);
        logger.info(log);
    }

    override async cmd() {
        ChatKickUserEventVK.addCallback(this.kickController);
    }
}

export default new TechKickModule();
