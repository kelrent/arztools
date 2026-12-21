import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import { MessageEventContext } from 'vk-io';

export default async (ctx: MessageContext | MessageEventContext, next: NextMiddleware) => {
  ctx.userdata = {
    botUser: null,
    authUser: null,
    toolsUser: null,
    adminUser: null,
    userInfoVK: null,
    techUser: null,
    leaderUser: null,
    args: [],
    sign: '',
    cmdName: '',
    cmdOnly: '',
    cmd: null,
    button: null,
    buttonName: '',
    vkName: ''
  };
  ctx.users = {};
  await next();
};
