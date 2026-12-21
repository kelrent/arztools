import { MessageContext } from 'vk-io';
import { MessageEventContext, APIError } from 'vk-io';
import checkCooldown from '~/helpers/checkCooldown';
import logger from '~/logger';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import errorsService from '~/services/errors.service';
import keyboardsService from '~/services/keyboards.service';

async function sendWarning(context: MessageContext | MessageEventContext, message: string): Promise<void> {
  if (context instanceof MessageEventContext) {
    await vk.snackbar(context, `⚠️ ${message}`);
  } else {
    await SendVK.warn(context, message);
  }
}

export default async (context: MessageContext | MessageEventContext) => {
  const client = vk;

  if (!client.isCommandsInitalized()) {
    if (context instanceof MessageEventContext) {
      return await vk.snackbar(context, '⚠️ Команды не загружены. Повторите попытку позже');
    }

    return SendVK.warn(context, 'Команды не загружены. Повторите попытку позже');
  }

  const button = context.userdata.button;
  const buttonName = context.userdata.buttonName;

  if (!button || !buttonName) {
    return;
  }

  if (!(context instanceof MessageEventContext) && context.hasMessagePayload && context.messagePayload['cfbuttonname']) {
    const keyboard = await keyboardsService.getKeyboardByPeerId(context.peerId);
    if (keyboard && keyboard.isDeleted) {
      return SendVK.warn(context, 'Клавиатура на стадии удалении. Повторите попытку');
    }
  }

  client.logButton(context);

  const senderId = context instanceof MessageEventContext ? context.userId : context.senderId;

  if (!vk.isDeveloper(senderId)) {
    const [isCooldownPassed, remainingTime] = checkCooldown(String(senderId), buttonName, button.settings.cooldown ?? 5);

    if (!isCooldownPassed) {
      return await sendWarning(context, `Подождите ещё ${remainingTime.toFixed(1)} секунд перед повторным использованием кнопки ${buttonName}`);
    }
  }

  if (button.settings.logsCommand) {
    if (client.cachedLogsUsers.has(senderId)) {
      return await sendWarning(context, 'Вы уже обращаетесь к логам/shinoa, дождитесь завершения предыдущего запроса..');
    } else {
      client.cachedLogsUsers.add(senderId);
    }
  }

  try {
    await button.execute(context, null);

    if (context instanceof MessageEventContext) {
      await vk.client.api.messages
        .sendMessageEventAnswer({
          event_id: context.eventId,
          user_id: context.userId,
          peer_id: context.peerId
        })
        .catch(() => { });
    }
  } catch (err: any) {
    if (err instanceof APIError) {
      logger.warn(err);
      const errorMessage = `Произошла ошибка при выполнении кнопки ${buttonName}\nОшибка от VK: ${err.message} [Код: ${err.code}]`;

      if (context instanceof MessageEventContext) {
        await vk.snackbar(context, '❌ Произошла ошибка при выполнении запроса!');
      } else {
        await SendVK.danger(context, errorMessage);
      }
    } else {
      logger.error(err);
      const { id } = await errorsService.createError({
        authorId: senderId,
        chatId: context.peerId,
        errorInfo: JSON.stringify(err),
        debugInfo: JSON.stringify({
          middleware: context.userdata,
          error: err.message
        })
      });

      const errorMessage = `Произошла ошибка при выполнении кнопки "${buttonName}"\nКод ошибки: #${id}`;

      if (context instanceof MessageEventContext) {
        await vk.snackbar(context, '❌ Произошла ошибка при выполнении запроса!');
      } else {
        await SendVK.danger(context, errorMessage);
      }
    }
  } finally {
    if (button.settings.logsCommand) {
      client.cachedLogsUsers.delete(senderId);
    }
  }
};
