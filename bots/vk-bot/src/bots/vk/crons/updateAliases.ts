import logger from '~/logger';
import BaseCron from '~/structures/BaseCron';
import { updateAliases } from '~/forum/alias';

class UpdateAliasesCron extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'updateAliases',
        time: '0 * * * *',
        description: 'Обновление форумных алиасов',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  override async cmd() {
    await updateAliases();
    logger.log('Алиасы обновлены');
  }
}

export default new UpdateAliasesCron();
