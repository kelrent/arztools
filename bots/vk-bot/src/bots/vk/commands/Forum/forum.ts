import { MessageContext } from 'vk-io';
import { Keyboard } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import SendVK from '~/structures/SendVK';
import forumService from '~/services/forum.service';
import { updateAliases } from '~/forum/alias';

class ForumCommand extends BaseCommand {
  constructor() {
    super({
      data: { name: 'forum', description: 'Изменение настроек команды /жб' },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: false,
        category: 'Forum',
        canUseInDirect: true,
        canUseInChats: false,
        cooldown: 5,
        disabled: false,
        access: 6,
        typeAccess: 'admins'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    const cmd = `${ctx.userdata.cmdOnly}`;
    const usage = [
      `${cmd} [параметры]`,
      '',
      '',
      'Параметры форумов:',
      `${cmd} get_forums - вывод всех форумов серверов и их ID`,
      `${cmd} edit_forum [Forum ID] - изменение форума сервера`,
      `${cmd} add_forum [Server ID] - добавление форума сервера`,
      '',
      'Параметры разделов:',
      `${cmd} get_sections [Forum ID] - вывод всех разделов форума`,
      `${cmd} edit_section [Section ID] - изменение раздела форума`,
      `${cmd} add_section [Forum ID] - добавление раздела для форума`,
      '',
      'Прочее:',
      `${cmd} update - Обновить разделы форумов`,
      '',
      `❔ Форум содержит список разделов которые доступны в /жб именно на вашем сервере`
    ];

    const validTypes = ['get_sections', 'get_forums', 'edit_section', 'edit_forum', 'add_forum', 'add_section', 'update'];

    if (!args?.[0] || !validTypes.includes(args[0].toLowerCase())) {
      await SendVK.usage(ctx, usage.join('\n'));
      return;
    }

    const type = args[0].toLowerCase() as (typeof validTypes)[number];

    if (type === 'edit_section') {
      if (!args[1] || isNaN(+args[1])) {
        await SendVK.danger(ctx, 'ID должен быть числом');
        return;
      }

      const id = +args[1];

      const section = await forumService.getSectionById(id);
      if (!section) {
        await SendVK.warn(ctx, 'Раздел не найдены');
        return;
      }

      const msg = [`📚 Раздел №${section.id} "${section.name}" (${section.forum.name})`, '', `🌐 Ссылка: ${section.url}`];
      const keyboard = Keyboard.builder()
        .textButton({
          label: 'Изменить название',
          payload: {
            command: 'forumEdit',
            type: 'section',
            action: 'name',
            sectionId: section.id
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .textButton({
          label: 'Изменить ссылку',
          payload: {
            command: 'forumEdit',
            type: 'section',
            action: 'link',
            sectionId: section.id
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .row()
        .textButton({
          label: 'Изменить привязку к разделу',
          payload: {
            command: 'forumEdit',
            type: 'section',
            action: 'forumId',
            sectionId: section.id
          },
          color: Keyboard.PRIMARY_COLOR
        })
        .inline(true)
        .row();

      await ctx.reply(msg.join('\n'), { keyboard });
    }

    if (type === 'edit_forum') {
      if (!ctx.userdata.adminUser || ctx.userdata.adminUser.access < 8) {
        await SendVK.warn(ctx, `Редактировать форумы могут только разработчики`);
        return;
      }

      if (!args[1] || isNaN(+args[1])) {
        await SendVK.danger(ctx, 'ID должен быть числом');
        return;
      }

      const id = +args[1];

      const forum = await forumService.getForumById(id);
      if (!forum) {
        await SendVK.warn(ctx, 'Форум не найден');
        return;
      }

      const msg = [];
      msg.push(`${forum.name} (${forum.type})\n` + `🌐 Основной: ${forum.mainUrl}\n` + `⚙️ Технический: ${forum.techUrl}\n` + `🛠️ Тех. название: ${forum.techName}\n`);

      const keyboard = Keyboard.builder()
        .textButton({
          label: 'Изменить основную ссылку',
          payload: {
            command: 'forumEdit',
            action: 'link',
            type: 'forum',
            forumId: forum.id
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .textButton({
          label: 'Изменить ссылку на тех. раздел',
          payload: {
            command: 'forumEdit',
            action: 'linkTech',
            type: 'forum',
            forumId: forum.id
          },
          color: Keyboard.SECONDARY_COLOR
        })
        .row()
        .textButton({
          label: 'Изменить тип',
          payload: {
            command: 'forumEdit',
            action: 'type',
            type: 'forum',
            forumId: forum.id
          },
          color: Keyboard.PRIMARY_COLOR
        })
        .textButton({
          label: 'Изменить номер сервера',
          payload: {
            command: 'forumEdit',
            action: 'number',
            type: 'forum',
            forumId: forum.id
          },
          color: Keyboard.PRIMARY_COLOR
        })
        .row()
        .textButton({
          label: 'Изменить название',
          payload: {
            command: 'forumEdit',
            action: 'name',
            type: 'forum',
            forumId: forum.id
          },
          color: Keyboard.PRIMARY_COLOR
        })
        .textButton({
          label: 'Изменить название тех. раздела',
          payload: {
            command: 'forumEdit',
            action: 'techName',
            type: 'forum',
            forumId: forum.id
          },
          color: Keyboard.PRIMARY_COLOR
        })
        .inline(true)
        .row();

      await ctx.reply(msg.join('\n'), { keyboard });
      return;
    }

    if (type === 'get_sections') {
      if (!args[1] || isNaN(+args[1])) {
        await SendVK.danger(ctx, 'ID должен быть числом');
        return;
      }

      const id = +args[1];
      const sections = await forumService.getSectionsByForumId(id);
      if (!sections || sections.forumSections.length === 0) {
        await SendVK.warn(ctx, 'Разделы не найдены');
        return;
      }

      const msg = [];
      msg.push(`${sections.name} (${sections.type})\n` + `🌐 Основной: ${sections.mainUrl}\n` + `⚙️ Технический: ${sections.techUrl}\n` + `🛠️ Тех. название: ${sections.techName}\n`);
      msg.push('📚 Разделы:\n');
      for (const section of sections.forumSections) {
        msg.push(`\nID: ${section.id} | ${section.name} \n🌐 Ссылка: ${section.url}`);
      }

      await ctx.reply(msg.join('\n'));
    }

    if (type === 'get_forums') {
      const forums = await forumService.getForums();
      if (!forums || forums.length === 0) {
        await SendVK.warn(ctx, 'Форумы не найдены');
        return;
      }

      let msg = ['📚 Форумы:\n'];
      let count = 0;

      for (const forum of forums) {
        msg.push(`ID: ${forum.id} | ${forum.name} (${forum.type})\n` + `🌐 Основной: ${forum.mainUrl}\n` + `⚙️ Технический: ${forum.techUrl}\n` + `🛠️ Тех. название: ${forum.techName}\n`);
        count++;

        if (count % 30 === 0) {
          await ctx.reply(msg.join('\n'));
          msg = ['📚 Форумы (продолжение):\n'];
        }
      }
      if (msg.length > 1) {
        await ctx.reply(msg.join('\n'));
      }
    }

    const isCancel = async (text?: string) => {
      if (text?.toLowerCase() === 'отмена') {
        await SendVK.warn(ctx, 'Действие отменено');
        return true;
      }

      return false;
    };

    if (type === 'add_forum') {
      if (!ctx.userdata.adminUser || ctx.userdata.adminUser.access < 8) {
        await SendVK.warn(ctx, `Добавлять форумы могут только разработчики`);
        return;
      }

      let q_name = await ctx.question('Укажите название раздела (или напишите "отмена" для выхода)');
      if (await isCancel(q_name.text)) return;

      while (!q_name.text) {
        q_name = await ctx.question('✍ Название должно содержать текстовое значение, попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_name.text)) return;
      }
      const name = q_name.text as string;

      let q_numberServer = await ctx.question('Укажите номер сервера (или напишите "отмена")');
      if (await isCancel(q_numberServer.text)) return;

      while (!q_numberServer.text || isNaN(Number(q_numberServer.text))) {
        q_numberServer = await ctx.question('✍ Введите числовое значение, попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_numberServer.text)) return;
      }
      const number = q_numberServer.text as string;

      let q_mainUrl = await ctx.question('Укажите основную ссылку на раздел (пример: forum/444) или "отмена"');
      if (await isCancel(q_mainUrl.text)) return;

      while (!q_mainUrl.text) {
        q_mainUrl = await ctx.question('✍ Ссылка должна содержать текстовое значение, попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_mainUrl.text)) return;
      }
      const mainUrl = q_mainUrl.text as string;

      let q_tech = await ctx.question('Укажите ссылку на тех. раздел (пример: forum/444) или "отмена"');
      if (await isCancel(q_tech.text)) return;

      while (!q_tech.text || !q_tech.text.startsWith('forums/')) {
        q_tech = await ctx.question('✍ Ссылка должна быть в формате "forums/{ID}" (пример: forums/444)!\nВведите ссылку ещё или напишите "отмена":');
        if (await isCancel(q_tech.text)) return;
      }

      const techUrl = q_tech.text as string;

      let q_type = await ctx.question('Укажите тип раздела (crmp | samp | mobile) или "отмена"');
      if (await isCancel(q_type.text)) return;

      while (!q_type.text || !['crmp', 'samp', 'mobile'].includes(q_type.text.toLowerCase())) {
        q_type = await ctx.question('✍ Тип должен быть crmp, samp или mobile. Попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_type.text)) return;
      }
      const type = q_type.text as 'crmp' | 'samp' | 'mobile';

      let q_techName = await ctx.question('Укажите техническое название раздела (или "отмена")');
      if (await isCancel(q_techName.text)) return;

      while (!q_techName.text) {
        q_techName = await ctx.question('✍ Название должно содержать текстовое значение, попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_techName.text)) return;
      }
      const techName = q_techName.text as string;

      await forumService.createForum({
        name,
        mainUrl,
        techUrl,
        type,
        techName,
        number: +number
      });

      await SendVK.success(ctx, `Форум успешно добавлен!\n\n1. ${name} (${type})\n2. Основная ссылка: ${mainUrl}\n3. Тех. ссылка: ${techUrl}\n4. Тип: ${type}\n5. Тех. название: ${techName}`);
      return;
    }

    if (type === 'update') {
      await updateAliases();
      await SendVK.success(ctx, `Разделы форума обновлены!`);
      return;
    }

    if (type === 'add_section') {
      let q_numberServer = await ctx.question('Укажите ID форума в БД (из /forum get_forums) или напишите "отмена"');
      if (await isCancel(q_numberServer.text)) return;

      while (!q_numberServer.text || isNaN(Number(q_numberServer.text)) || !(await forumService.getForumById(+q_numberServer.text).then((res) => !!res))) {
        q_numberServer = await ctx.question('✍ Номер форума должен содержать числовое значение либо его не существует, попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_numberServer.text)) return;
      }

      const forumId = +(q_numberServer.text as string);

      let q_name = await ctx.question('Укажите название раздела или напишите "отмена"');
      if (await isCancel(q_name.text)) return;

      while (!q_name.text) {
        q_name = await ctx.question('✍ Название должно содержать текстовое значение, попробуйте еще раз или напишите "отмена":');
        if (await isCancel(q_name.text)) return;
      }
      const name = q_name.text as string;

      let q_mainUrl = await ctx.question('Укажите ссылку на раздел (пример: forum/444) или "отмена"');
      if (await isCancel(q_mainUrl.text)) return;

      while (!q_mainUrl.text || !q_mainUrl.text.startsWith('forums/')) {
        q_mainUrl = await ctx.question('✍ Ссылка должна быть в формате "forums/{ID}" (пример: forums/444)!\nВведите ссылку ещё раз или напишите "отмена":');
        if (await isCancel(q_mainUrl.text)) return;
      }
      const url = q_mainUrl.text as string;

      await forumService.createSection({
        name,
        url,
        forumId
      });

      await SendVK.success(ctx, `Раздел успешно добавлен!\n\n1. ${name}\n2. Ссылка: ${url}\n3. ID форума из базы данных: ${forumId}`);
    }
  }
}

export default new ForumCommand();
