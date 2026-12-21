import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import vk from '~/bots/vk';
import sendVK from '~/structures/SendVK';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  let command = ctx.text!.split(/\s+/)[0];
  if (!command || !/^[!?\/]/.test(command)) {
    return await next();
  }

  if (!command.startsWith('/')) {
    return;
  }

  command = command.split('/')[1];
  if (!command) {
    return await next();
  } else {
    command = command.toLowerCase();
  }

  let baseCmd = vk.getCommand(command);
  if (!baseCmd) {
    if (ctx.isDM) {
      ctx.send('🫤 Неизвестная команда! Список доступных команд вы можете узнать в /help');
    }

    return;
  }

  if (typeof baseCmd.settings.chatsId === 'object') {
    let chats: number[];

    if (typeof baseCmd.settings.chatsId === 'function') {
      const result = await (baseCmd.settings.chatsId as () => Promise<number[]>).call(command);
      chats = Array.isArray(result) ? result : [];
    } else if ('then' in baseCmd.settings.chatsId) {
      const result = await baseCmd.settings.chatsId;
      chats = Array.isArray(result) ? result : [];
    } else {
      chats = baseCmd.settings.chatsId;
    }

    if (!Array.isArray(chats) || (chats.length !== 0 && !chats.includes(ctx.peerId))) {
      return await sendVK.warn(ctx, 'Использовать команду можно только в определенных чатах!');
    }
  }

  ctx.userdata.cmdName = command;
  ctx.userdata.cmd = baseCmd;
  ctx.userdata.sign = ctx.text!.slice(0, 1);
  ctx.userdata.cmdOnly = ctx.userdata.sign + ctx.userdata.cmdName;

  await next();
};
