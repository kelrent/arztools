import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  const args: string[] = ctx.text!.split(' ').filter((arg) => arg !== '');
  args.shift();

  ctx.userdata.args = args;
  await next();
};
