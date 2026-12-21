import logger from "~/logger";
import vk from "~/bots/vk";

interface IMessagesChangeConversationMemberRestrictionsMuteOptions {
    peer_id: number;
    member_ids: number;
    action: 'ro';
    for?: number;
}

interface IMessagesChangeConversationMemberRestrictionsResponse {
    failed_member_ids: Array<number>;
}

interface IMuteUserAnswerSuccess {
    success: true
}

interface IMuteUserAnswerError {
    success: false,
    error: string
}

type IMuteUserAnswer = IMuteUserAnswerSuccess | IMuteUserAnswerError;

export default async (chatId: number, userId: number, seconds?: number): Promise<IMuteUserAnswer> => {
    const options: IMessagesChangeConversationMemberRestrictionsMuteOptions = {
        peer_id: chatId < 2_000_000_000 ? chatId + 2_000_000_000 : chatId,
        member_ids: userId,
        action: 'ro',
        for: seconds
    };

    try {
        const result: IMessagesChangeConversationMemberRestrictionsResponse = await vk.client.api.call(
            'messages.changeConversationMemberRestrictions',
            options
        );

        if (result.failed_member_ids.length > 0) {
            throw new Error("User has not muted");
        }

        return { success: true };
    } catch (e: any) {
        logger.warn(e);
        return { success: false, error: String(e.message) };
    }
};
