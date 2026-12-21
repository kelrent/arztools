import { arizonaForumService, rodinaForumService } from '~/forum/forum-service';
import BaseCron from '~/structures/BaseCron';

class UpdateSessionCron extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'updateSessionCron',
        time: '0 0 * * *',
        description: 'Обновление сессий форумов',
        startOnAppStart: false
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  override async cmd() {
    await arizonaForumService.init();
    await rodinaForumService.init();
  }
}

export default new UpdateSessionCron();
