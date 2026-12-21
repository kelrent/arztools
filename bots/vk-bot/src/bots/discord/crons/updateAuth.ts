import logger from '~/logger';
import authService from '~/services/auth.service';
import usersService from '~/services/users.service';
import BaseCron from '~/structures/BaseCron';

class UpdateAuthDiscord extends BaseCron {
  constructor() {
    super({
      data: { name: 'UpdateAuthDiscord', time: '0 * * * *', description: 'Обновление Auth ID', startOnAppStart: false },
      settings: undefined,
      beforeExecute: []
    });
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    const discordUsers = await usersService.getUsers();
    const vkUsers = await authService.getUsersHasDiscord();

    for (const user of discordUsers) {
      const vkUser = vkUsers.find((vkUser) => BigInt(Number(vkUser.ds_id)) === BigInt(user.id));
      await usersService.updateAuthId(user.id, vkUser ? vkUser.id : null);
    }

    logger.log('Auth ID обновлены');
  }
}

export default new UpdateAuthDiscord();
