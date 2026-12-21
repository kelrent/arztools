import { MessageContext } from 'vk-io';
import BaseCommand from '~/structures/BaseCommand';
import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import logger from '~/logger';
import { gmail } from '~/structures/GoogleAPI';

const TOKEN_PATH = path.join(process.cwd(), 'src', 'google', 'token.json');
const CREDENTIALS_PATH = path.join(process.cwd(), 'src', 'google', 'credentials.json');

class InitGmailCommand extends BaseCommand {
  constructor() {
    super({
      data: {
        name: 'initgmail',
        description: 'Инициализация Gmail API'
      },
      beforeExecute: [],
      settings: {
        chatsId: [],
        aliases: [],
        devOnly: true,
        category: 'Developers',
        canUseInDirect: true,
        canUseInChats: false,
        cooldown: 5,
        disabled: false,
        access: 0,
        typeAccess: 'none'
      }
    });
  }

  protected async cmd(ctx: MessageContext, args: string[]): Promise<void> {
    if (!fs.existsSync(CREDENTIALS_PATH)) {
      ctx.reply('⚠️ Ошибка: credentials.json не найден.');
      return;
    }

    const { installed } = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, 'utf-8'));
    const oAuth2Client = new google.auth.OAuth2(installed.client_id, installed.client_secret, installed.redirect_uris[0]);

    if (!args[0]) {
      const authUrl = oAuth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: ['https://www.googleapis.com/auth/gmail.readonly'],
        prompt: 'consent'
      });
      ctx.reply(`Перейди по ссылке для авторизации:\n${authUrl}\n\nДалее введи команду ещё раз с полученным кодом: /initgmail <код>`);
      return;
    }

    const code = args[0];
    try {
      const { tokens } = await oAuth2Client.getToken(code);
      oAuth2Client.setCredentials(tokens);

      if (!tokens.refresh_token) {
        ctx.reply('❌ Ошибка: не получен refresh_token. Попробуйте авторизацию заново.');
        return;
      }

      const tokenData = {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        scope: tokens.scope,
        token_type: tokens.token_type,
        expiry_date: tokens.expiry_date
      };

      fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokenData, null, 2));

      gmail.reloadToken();

      ctx.reply('✅ Gmail API успешно инициализирован!');
    } catch (err: any) {
      logger.error(err);

      if (err.message?.includes('invalid_grant')) {
        ctx.reply('❌ Код авторизации недействителен или истек. Получите новый код авторизации.');
      } else if (err.message?.includes('redirect_uri_mismatch')) {
        ctx.reply('❌ Ошибка redirect_uri. Проверьте настройки в Google Cloud Console.');
      } else {
        ctx.reply(`❌ Ошибка авторизации: ${err.message || 'Неизвестная ошибка'}`);
      }
    }
  }
}

export default new InitGmailCommand();
