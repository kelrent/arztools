import { fileURLToPath } from 'url';
import { ActivityType } from 'discord.js';
import { DISCORD_TOKEN } from '~/envs';
import ClientDiscord from '~/structures/ClientDiscord';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname);

const discord = new ClientDiscord({
  path: {
    interaction: {
      autocomplete: path.join(baseDir, 'interaction', 'autocomplete'),
      buttons: path.join(baseDir, 'interaction', 'buttons'),
      command: path.join(baseDir, 'interaction', 'commands'),
      contextMenus: path.join(baseDir, 'interaction', 'context-menus'),
      modals: path.join(baseDir, 'interaction', 'modals'),
      selectMenus: path.join(baseDir, 'interaction', 'select-menus')
    },
    modules: path.join(baseDir, 'modules'),
    crons: path.join(baseDir, 'crons')
  },
  developers: [
    '442769686057189396', // Vannozzo
    '945333827025371147' // Cosmo
  ],
  evalChannels: ['1149068790072615045'],
  presence: {
    activities: [
      {
        type: ActivityType.Custom,
        name: `🛠️ arztools.tech`
      }
    ]
  },
  token: DISCORD_TOKEN
});

discord.start();

export default discord;
