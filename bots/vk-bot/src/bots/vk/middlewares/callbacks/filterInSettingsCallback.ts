import { MessageEventContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import { getServerInfo } from '~/constants';
import vk from '~/bots/vk';
import authService from '~/services/auth.service';

export default async (ctx: MessageEventContext, next: NextMiddleware) => {
  const payload = ctx.eventPayload?.payload || ctx.eventPayload;

  if (!payload || !payload.command) {
    await next();
    return;
  }

  const buttonName = payload.command;
  const button = vk.getButton(buttonName);

  if (!button || button.type !== 'callback') {
    await next();
    return;
  }

  if (button.settings.typeAccess === 'admins') {
    const { adminUser } = ctx.userdata;
    if (!adminUser) {
      return await next();
    }

    const serverSettings = await authService.getSettingsByServerId(Number(adminUser?.server));
    const settingsKey = serverSettings != null ? Object.keys(serverSettings) : 0;
    const serverName = await getServerInfo(adminUser?.server).then((r) => r?.shortName ?? 'Неизвестный');

    if (Number(adminUser?.access) < 7) {
      if (!button.settings.devOnly && (serverSettings === null || settingsKey === 0)) {
        await vk.snackbar(ctx, `⚠️ Для сервера '${serverName}' не найдено настроек в Arizona Admins!`);
        return;
      }

      if (!button.settings.devOnly && !serverSettings['connected']) {
        await vk.snackbar(ctx, `⚠️ Сервер '${serverName}' не подключен к системе Arizona Admins!`);
        return;
      }

      let needAccess = button.settings.access;
      const cmdSetting = serverSettings['vk']['commands'][buttonName];

      if (cmdSetting !== undefined) {
        if (!cmdSetting.enable) {
          await vk.snackbar(ctx, `⚠️ Данная команда не поддерживается сервером '${serverName}'!`);
          return;
        }

        needAccess = cmdSetting.access;
      }

      if (!button.settings.devOnly && needAccess > Number(adminUser?.access)) {
        await vk.snackbar(ctx, '⚠️ У вас недостаточно прав!');
        return;
      }
    }

    if ((adminUser?.accept !== 1 && Number(adminUser?.access) <= 0) || adminUser?.server === 0) {
      await vk.snackbar(ctx, '❌ Ваш аккаунт Arizona Admins не настроен!');
      return;
    }
  }

  await next();
};
