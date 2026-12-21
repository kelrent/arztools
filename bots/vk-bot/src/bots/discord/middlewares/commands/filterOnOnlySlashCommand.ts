import { Command } from '~/types';

export default (command: Command<'anyCommand'>) => {
  return !(command.userdata.cmd?.settings.isOnlySlash && !command.isInteraction);
};
