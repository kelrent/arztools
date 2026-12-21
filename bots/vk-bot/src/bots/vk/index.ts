import VKClient from '~/structures/VKClient';

const vk = new VKClient({
  developers: {
    [294033417]: {
      icon: '👑',
      name: 'Roy Shelby',
      text: 'Директор проекта Arizona Tools'
    },
    [331638453]: {
      icon: '🏆',
      name: 'Cosmo',
      text: 'Главный разработчик Arizona Tools'
    },
    [454899289]: {
      icon: '🐺',
      name: 'Elvis',
      text: 'Веб-разработчик Arizona Tools'
    },
    [540545337]: {
      icon: '😼',
      name: 'BostKing102',
      text: 'Разработчик Arizona Tools'
    },
    [133031610]: {
      icon: '👿',
      name: 'LUXFERO',
      text: 'Веб-разработчик Arizona Tools'
    },
    [320677215]: {
      icon: '🧑‍💻',
      name: 'Vannozzo',
      text: 'Веб-разработчик Arizona Tools'
    },
    [698345048]: {
      icon: '🤖',
      name: 'Arizona Root',
      text: 'Бот-помощник проекта Arizona Tools'
    },
    [1080229699]: {
      icon: '🤖',
      name: 'Beta Root',
      text: 'Бот-помощник проекта Arizona Tools'
    },
  },
  paths: {
    commands: './src/bots/vk/commands/',
    modules: './src/bots/vk/modules/',
    buttons: './src/bots/vk/buttons/',
    crons: './src/bots/vk/crons/'
  }
});

vk.start();

export default vk;
