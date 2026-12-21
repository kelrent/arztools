import { Command } from '~/types/commands.types';
import { Message } from 'discord.js';
import getAuthor from '~/helpers/getAuthor';

export default (command: Command<'message'> | Command<'interaction'>) => {
  // @ts-ignore
  command.userdata = {};
  command.userdata.args = [];
  command.isInteraction = !(command instanceof Message);
  command.userdata.executor = getAuthor(command);

  return true;
};
