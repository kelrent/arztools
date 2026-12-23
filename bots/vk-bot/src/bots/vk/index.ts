import VKClient from '~/structures/VKClient';

const vk = new VKClient({
  developers: process.env.ZENO_LOCAL ? {
    [Number(process.env.OWNER_VK_ID)]: { icon: '👑', name: 'Owner', text: 'Владелец Zeno Tools' }
  } : {
    [294033417]: {
      icon: '👑',
      name: 'Roy Shelby',
      text: 'Директор проекта Zeno Tools'
    },
    [331638453]: {
      icon: '🏆',
      name: 'Cosmo',
      text: 'Главный разработчик Zeno Tools'
    },
    [454899289]: {
      icon: '🐺',
      name: 'Elvis',
      text: 'Веб-разработчик Zeno Tools'
    },
    [540545337]: {
      icon: '😼',
      name: 'BostKing102',
      text: 'Разработчик Zeno Tools'
    },
    [133031610]: {
      icon: '👿',
      name: 'LUXFERO',
      text: 'Веб-разработчик Zeno Tools'
    },
    [320677215]: {
      icon: '🧑‍💻',
      name: 'Vannozzo',
      text: 'Веб-разработчик Zeno Tools'
    },
    [698345048]: {
      icon: '🤖',
      name: 'Arizona Root',
      text: 'Бот-помощник проекта Zeno Tools'
    },
    [1080229699]: {
      icon: '🤖',
      name: 'Beta Root',
      text: 'Бот-помощник проекта Zeno Tools'
    },
  },
  paths: {
    commands: './src/bots/vk/commands/',
    modules: './src/bots/vk/modules/',
    buttons: './src/bots/vk/buttons/',
    crons: './src/bots/vk/crons/'
  }
});

if (!process.env.ZENO_LOCAL) vk.start();

export default vk;
