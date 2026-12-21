import { MessageContext } from 'vk-io';
import BaseButton from '~/structures/BaseButton';
import SendVK from '~/structures/SendVK';
import forumService from '~/services/forum.service';

type TForumEditAction = 'type' | 'number' | 'name' | 'mainUrl' | 'techUrl' | 'techName';

interface IBaseForumEditCommand {
  command: 'forumEdit';
  type: 'forum' | 'section';
  action: string;
}

interface ForumEditForumCommand extends IBaseForumEditCommand {
  type: 'forum';
  action: TForumEditAction;
  forumId: number;
}

interface ForumEditSectionCommand extends IBaseForumEditCommand {
  type: 'section';
  action: 'forumId' | 'name' | 'url';
  sectionId: number;
}

class ForumEditButton extends BaseButton {
  constructor() {
    super({
      data: { name: 'forumEdit', description: 'Изменить конфигурации Forum' },
      beforeExecute: [],
      settings: {
        type: 'text',
        devOnly: false,
        category: 'Developers',
        cooldown: 0,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  public getPayload<T>(ctx: MessageContext) {
    if (ctx.messagePayload['type'] === 'forum') {
      return ctx.messagePayload as T;
    }

    if (ctx.messagePayload['type'] === 'section') {
      return ctx.messagePayload as T;
    }
  }

  protected async cmd(ctx: MessageContext): Promise<void> {
    if (ctx.messagePayload['type'] === 'forum') {
      const payload = this.getPayload<ForumEditForumCommand>(ctx);
      if (!payload) {
        await SendVK.danger(ctx, 'Ошибка при получении данных кнопки. Повторите позже.');
        return;
      }

      if (payload.action === 'number') {
        let question = await ctx.question('Введите новый номер форума');
        while (!question.text || isNaN(Number(question.text)) || Number(question.text) < 0) {
          question = await ctx.question('Номер форума должен быть числом и не меньше 0!\nВведите новый номер форума');
        }

        const id = Number(question.text);

        if (id === payload.forumId) {
          await SendVK.warn(ctx, 'Новый номер форума совпадает со старым! Повторите попытку еще раз');
          return;
        }

        await forumService.updateForum(payload.forumId, 'number', id);
        await SendVK.success(ctx, 'Номер форума успешно изменен');
        return;
      }

      if (payload.action === 'type') {
        let question = await ctx.question('Введите новый тип форума (crmp/mobile/samp)');
        while (!question.text || !['crmp', 'mobile', 'samp'].includes(question.text.toLowerCase())) {
          question = await ctx.question('Тип форума должен быть crmp/mobile/samp!\nВведите новый тип форума');
        }

        const value = question.text.toLowerCase();

        await forumService.updateForum(payload.forumId, 'type', value);
        await SendVK.success(ctx, 'Тип форума успешно изменен');
        return;
      }

      if (payload.action === 'name') {
        let question = await ctx.question('Введите новое название форума');
        while (!question.text) {
          question = await ctx.question('Название форума не может быть пустым!\nВведите новое название форума');
        }

        const name = question.text;

        await forumService.updateForum(payload.forumId, 'name', name);
        await SendVK.success(ctx, 'Название форума успешно изменено');
        return;
      }

      if (payload.action === 'mainUrl') {
        let question = await ctx.question('Введите новый URL главной страницы форума');
        while (!question.text || !question.text.startsWith('forums/')) {
          question = await ctx.question('URL главной страницы форума должен начинаться с "forums/"!\nВведите новый URL главной страницы форума');
        }

        const value = question.text;

        await forumService.updateForum(payload.forumId, 'mainUrl', value);
        await SendVK.success(ctx, 'URL главной страницы форума успешно изменен');
        return;
      }

      if (payload.action === 'techUrl') {
        let question = await ctx.question('Введите новый URL технической страницы форума');
        while (!question.text || !question.text.startsWith('forums/')) {
          question = await ctx.question('URL технической страницы форума должен начинаться с "forums/"!\nВведите новый URL технической страницы форума');
        }

        const value = question.text;

        await forumService.updateForum(payload.forumId, 'techUrl', value);
        await SendVK.success(ctx, 'URL технической страницы форума успешно изменен');
        return;
      }

      if (payload.action === 'techName') {
        let question = await ctx.question('Введите новое название технической страницы форума');
        while (!question.text) {
          question = await ctx.question('Название технической страницы форума не может быть пустым!\nВведите новое название технической страницы форума');
        }
        const value = question.text;

        await forumService.updateForum(payload.forumId, 'techName', value);
        await SendVK.success(ctx, 'Название технической страницы форума успешно изменено');
        return;
      }
    }

    if (ctx.messagePayload['type'] === 'section') {
      const payload = this.getPayload<ForumEditSectionCommand>(ctx);
      if (!payload) {
        await SendVK.danger(ctx, 'Ошибка при получении данных кнопки. Повторите позже.');
        return;
      }

      if (payload.action === 'forumId') {
        let question = await ctx.question('Укажите номер форума (ID из базы данных)');
        while (!question.text || isNaN(Number(question.text)) || !(await forumService.getForumById(+question.text).then((res) => !!res))) {
          question = await ctx.question('✍ Номер форума должен содержать числовое значение либо его не существует, попробуйте еще раз:');
        }

        const id = Number(question.text);

        await forumService.updateSection(payload.sectionId, 'forumId', id);
        await SendVK.success(ctx, 'Номер форума успешно изменен');
        return;
      }

      if (payload.action === 'name') {
        let question = await ctx.question('Введите новое название раздела');
        while (!question.text) {
          question = await ctx.question('Название раздела не может быть пустым!\nВведите новое название раздела');
        }

        const name = question.text;

        await forumService.updateSection(payload.sectionId, 'name', name);
        await SendVK.success(ctx, 'Название раздела успешно изменено');
        return;
      }

      if (payload.action === 'url') {
        let question = await ctx.question('Введите новый URL страницы раздела');
        while (!question.text || !question.text.startsWith('forums/')) {
          question = await ctx.question('URL страницы раздела должен начинаться с "forums/"!\nВведите новый URL страницы раздела');
        }

        const value = question.text;

        await forumService.updateSection(payload.sectionId, 'url', value);
        await SendVK.success(ctx, 'URL раздела форума успешно изменен');
        return;
      }
    }
  }
}

export default new ForumEditButton();
