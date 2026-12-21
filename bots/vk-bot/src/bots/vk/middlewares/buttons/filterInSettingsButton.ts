import { MessageContext } from 'vk-io';
import { NextMiddleware } from 'middleware-io';
import { getServerInfo } from '~/constants';
import sendVK from '~/structures/SendVK';
import authService from '~/services/auth.service';

export default async (ctx: MessageContext, next: NextMiddleware) => {
  if (ctx.userdata.button?.settings.typeAccess === 'admins') {
    const { adminUser } = ctx.userdata;
    if (!adminUser) {
      return await next();
    }

    const serverSettings = await authService.getSettingsByServerId(Number(adminUser?.server));
    const settingsKey = serverSettings != null ? Object.keys(serverSettings) : 0;
    const serverName = await getServerInfo(adminUser?.server).then((r) => r?.shortName ?? 'Неизвестный');

    if (Number(adminUser?.access) < 7) {
      if (!ctx.userdata.button?.settings.devOnly && (serverSettings === null || settingsKey === 0)) {
        return await sendVK.warn(ctx, `Для сервера '${serverName}' не найдено настроек в Arizona Admins!`);
      }

      if (!ctx.userdata.button.settings.devOnly && !serverSettings['connected']) {
        return await sendVK.warn(
          ctx,
          `Сервер '${serverName}' не подключен к системе Arizona Admins!\nДля подключения нашей системы руководство Вашего сервера всегда может обратиться в нашу [arztools|Техническую Поддержку]!`
        );
      }

      let needAccess = ctx.userdata.button.settings.access;
      const cmdSetting = serverSettings['vk']['commands'][ctx.userdata.cmdName];

      if (cmdSetting !== undefined) {
        if (!cmdSetting.enable) {
          return await sendVK.warn(ctx, `Данная команда не поддерживается сервером '${serverName}'!`);
        }

        needAccess = cmdSetting.access;
      }

      if (!ctx.userdata.button.settings.devOnly && needAccess > Number(adminUser?.access)) {
        const myAccess = serverSettings['access'][Number(adminUser?.access)] ?? `Не установлено (${Number(adminUser?.access)})`;
        const accessText = serverSettings['access'][needAccess] ?? `Не установлено (${needAccess})`;
        return await sendVK.warn(ctx, `Минимальный уровень доступа для использования данной команды: ${accessText} [У пользователя: ${myAccess}]`);
      }
    }

    if ((adminUser?.accept !== 1 && Number(adminUser?.access) <= 0) || adminUser?.server === 0) {
      return await sendVK.danger(ctx, 'Ваш аккаунт в Arizona Admins отключен или не настроен! Обратитесь к руководству своего сервера!');
    }
  }

  await next();
};
