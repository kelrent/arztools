import { IMessageContextSendOptions } from 'vk-io';
import { MessageContext } from 'vk-io';

class SendVK {
  async success(ctx: MessageContext, text: string | IMessageContextSendOptions, params?: IMessageContextSendOptions) {
    if (typeof text === 'string') {
      return await ctx.send(`✅ | ${text}`, params);
    }

    text.message = `✅ | ${text.message}`;
    return await ctx.send(text);
  }

  async usage(ctx: MessageContext, text: string | IMessageContextSendOptions, params?: IMessageContextSendOptions) {
    if (typeof text === 'string') {
      return await ctx.send(`🧠 | Правильная форма команды: ${text}`, params);
    }

    text.message = `🧠 | Правильная форма команды: ${text.message}`;
    return await ctx.send(text);
  }

  async warn(ctx: MessageContext, text: string | IMessageContextSendOptions, params?: IMessageContextSendOptions) {
    if (typeof text === 'string') {
      return await ctx.send(`⚠️ | ${text}`, params);
    }

    text.message = `⚠️ | ${text.message}`;
    return await ctx.send(text);
  }

  async danger(ctx: MessageContext, text: string | IMessageContextSendOptions, params?: IMessageContextSendOptions) {
    if (typeof text === 'string') {
      return await ctx.send(`⛔ | ${text}`, params);
    }

    text.message = `⛔ | ${text.message}`;
    return await ctx.send(text);
  }

  async debug(ctx: MessageContext, text: string | IMessageContextSendOptions, params?: IMessageContextSendOptions) {
    if (typeof text === 'string') {
      return await ctx.send(`⚙️ | ${text}`, params);
    }

    text.message = `⚙️ | ${text.message}`;
    return await ctx.send(text);
  }
}

export default new SendVK();
