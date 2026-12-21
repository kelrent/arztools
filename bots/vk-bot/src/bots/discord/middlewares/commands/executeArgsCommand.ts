import { Command } from '~/types';
import { Message } from 'discord.js';

export default (command: Command<'anyCommand'>) => {
  if (command instanceof Message) {
    command.userdata.args = command.content.slice(1).trim().split(/\s+/).slice(1);
  } else {
    command.userdata.args = command.options?.data ?? [];
  }

  return true;
};
