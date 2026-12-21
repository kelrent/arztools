import { ApplicationCommandOptionType, ChatInputCommandInteraction, CommandInteractionOption, GuildMember, Role } from 'discord.js';
import { TResolveValues, TValueArgs } from '~/types';
import guildService from '~/services/guild.service';
import usersService from '~/services/users.service';

/**
 * Gets the arguments from CommandInteraction.
 *
 * @param {ChatInputCommandInteraction} interaction - An interaction object from Discord.
 * @param {CommandInteractionOption[]} args - Command interaction options for resolution.
 * @returns {Record<string, TValueArgs>} An object with allowed argument values.
 *
 * @example
 * const args = getArgsInteraction(
 *   interaction,
 *   interaction.options.data
 * );
 * logger.log(args);
 */
export default (interaction: ChatInputCommandInteraction, args: CommandInteractionOption[]): Record<string, TValueArgs> => {
  const resolveValues: TResolveValues = {
    [ApplicationCommandOptionType.String]: (optionName: string) => interaction.options.getString(optionName) || '',
    [ApplicationCommandOptionType.Integer]: (optionName: string) => interaction.options.getInteger(optionName) || 0,
    [ApplicationCommandOptionType.Boolean]: (optionName: string) => interaction.options.getBoolean(optionName) || false,
    [ApplicationCommandOptionType.Number]: (optionName: string) => interaction.options.getNumber(optionName) || 0,
    [ApplicationCommandOptionType.User]: (optionName: string) => {
      const member = interaction.options.getMember(optionName) as GuildMember | null;
      return member instanceof GuildMember ? member : interaction.options.getUser(optionName) || null;
    },
    [ApplicationCommandOptionType.Role]: (optionName: string) => {
      const role = interaction.options.getRole(optionName) as Role | null;
      return role instanceof Role ? role : null;
    },
    [ApplicationCommandOptionType.Channel]: (optionName: string) => {
      return interaction.options.getChannel(optionName) ?? null;
    },
    [ApplicationCommandOptionType.Attachment]: (optionName: string) => interaction.options.getAttachment(optionName) || null
  };

  const resolvedArgs: Record<string, TValueArgs> = {};

  const resolveArgument = (arg: CommandInteractionOption): void => {
    const resolveFunction = resolveValues[arg.type];

    if (resolveFunction) {
      if (arg.type === ApplicationCommandOptionType.Subcommand) {
        resolvedArgs['subcommand'] = resolveFunction(arg.name);
        arg.options?.forEach(resolveArgument);
      } else {
        resolvedArgs[arg.name] = resolveFunction(arg.name);
      }

      if (arg.type === ApplicationCommandOptionType.User && arg.user) {
        const promises = [];
        let guildId = null;
        if (arg.member && 'guild' in arg.member) {
          guildId = arg.member.guild.id;
          promises.push(guildService.initGuilds([{ id: guildId, name: arg.member.guild.name }]));
        }

        promises.push(
          usersService.getUser({
            discordId: arg.user.id,
            discordTag: arg.user.tag
          })
        );

        Promise.all(promises);
      }
    }
  };

  args.forEach(resolveArgument);

  return resolvedArgs;
};
