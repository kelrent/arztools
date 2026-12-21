import { MessageContext } from 'vk-io';
import checkCooldown from '~/helpers/checkCooldown';
import logger from '~/logger';
import vk from '~/bots/vk';
import SendVK from '~/structures/SendVK';
import errorsService from '~/services/errors.service';
import { APIError } from 'vk-io';

export default async (context: MessageContext) => {
  const client = vk;
  if (!client.isCommandsInitalized()) {
    return SendVK.warn(context, 'Команды не загружены. Повторите попытку позже');
  }

  const command = context.userdata.cmd;
  const commandName = context.userdata.cmdName;
  if (!command || !commandName) {
    return;
  }

  client.logCommand(context);

  const senderId = context.senderId;

  if (!vk.isDeveloper(senderId)) {
    const [isCooldownPassed, remainingTime] = checkCooldown(String(context.senderId) as string, commandName, command.settings.cooldown ?? 5);
    if (!isCooldownPassed) {
      return SendVK.warn(context, `Подождите ещё ${remainingTime.toFixed(1)} секунд перед повторным использованием команды ${commandName}`);
    }
  }

  if (command.settings.logsCommand) {
    if (client.cachedLogsUsers.has(context.senderId)) {
      return SendVK.warn(context, 'Вы уже обращаетесь к логам/shinoa, дождитесь завершения предыдущего запроса..');
    } else {
      client.cachedLogsUsers.add(context.senderId);
    }
  }

  try {
    await command.execute(context, context.userdata.args);
  } catch (err: any) {
    if (err instanceof APIError) {
      logger.warn(err);
      SendVK.danger(context, `Произошла ошибка при выполнении команды ${commandName}\nОшибка от VK: ${err.message} [Код: ${err.code}]`);
    } else {
      logger.error(err);
      const { id } = await errorsService.createError({
        authorId: context.senderId,
        chatId: context.peerId,
        errorInfo: JSON.stringify(err),
        debugInfo: JSON.stringify({
          middleware: context.userdata,
          error: err.message
        })
      });
      await SendVK.danger(context, `Произошла ошибка при выполнении команды ${commandName}\nКод ошибки: #${id}`);
    }
  } finally {
    if (command.settings.logsCommand) {
      client.cachedLogsUsers.delete(context.senderId);
    }
  }
};
