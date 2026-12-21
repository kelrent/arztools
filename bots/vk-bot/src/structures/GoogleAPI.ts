import logger from '~/logger';
import { google, drive_v3, gmail_v1 } from 'googleapis';
import fs from 'fs';
import path from 'path';

class GoogleDrive {
  private drive: drive_v3.Drive;

  constructor(keyFile = './src/google/key.json') {
    const auth = new google.auth.GoogleAuth({
      keyFile,
      scopes: ['https://www.googleapis.com/auth/drive']
    });

    this.drive = google.drive({ version: 'v3', auth });
  }

  async grantAccess(fileId: string, email: string, role: 'reader' | 'writer' = 'writer') {
    const res = await this.drive.permissions.create({
      fileId,
      requestBody: {
        type: 'user',
        role,
        emailAddress: email
      },
      fields: 'id'
    });
    return res.data.id;
  }

  async revokeAccess(fileId: string, email: string) {
    const permissions = await this.drive.permissions.list({
      fileId,
      fields: 'permissions(id, type, role, emailAddress)'
    });
    const permission = permissions.data.permissions?.find((p: any) => p.emailAddress === email);
    if (!permission) throw new Error(`Права для ${email} не найдены`);

    await this.drive.permissions.delete({ fileId, permissionId: permission.id! });
    return permission.id;
  }

  async listAccess(fileId: string) {
    const permissions = await this.drive.permissions.list({
      fileId,
      fields: 'permissions(id, type, role, emailAddress)'
    });
    return permissions.data.permissions;
  }

  async listSheetsWithAccessBySheetsIDs(sheetsIds: string[]) {
    const result = await Promise.all(
      sheetsIds.map(async (sheetId) => {
        try {
          const fileRes = await this.drive.files.get({
            fileId: sheetId,
            fields: 'id, name, owners'
          });

          const permsRes = await this.drive.permissions.list({
            fileId: sheetId,
            fields: 'permissions(id, type, role, emailAddress)'
          });

          return {
            id: fileRes.data.id,
            name: fileRes.data.name,
            owners: fileRes.data.owners,
            permissions: permsRes.data.permissions
          };
        } catch (error: any) {
          logger.error(`Ошибка при получении данных для файла ${sheetId}:`, error.message);
          return null;
        }
      })
    );

    return result.filter((item): item is NonNullable<typeof item> => item !== null);
  }

  async listSheetsWithAccess(maxResults = 60) {
    const res = await this.drive.files.list({
      q: "mimeType='application/vnd.google-apps.spreadsheet'",
      pageSize: maxResults,
      fields: 'files(id, name, owners)'
    });

    const files = res.data.files || [];

    const result = await Promise.all(
      files.map(async (file: any) => {
        const perms = await this.drive.permissions.list({
          fileId: file.id!,
          fields: 'permissions(id, type, role, emailAddress)'
        });

        return {
          id: file.id,
          name: file.name,
          owners: file.owners,
          permissions: perms.data.permissions
        };
      })
    );

    return result;
  }

  async getSheetPermissions(sheetId: string) {
    const [file, perms] = await Promise.all([
      this.drive.files.get({
        fileId: sheetId,
        fields: 'id, name, owners'
      }),
      this.drive.permissions.list({
        fileId: sheetId,
        fields: 'permissions(id, type, role, emailAddress)'
      })
    ]);

    return {
      id: file.data.id,
      name: file.data.name,
      owners: file.data.owners,
      permissions: perms.data.permissions
    };
  }
}

class GoogleMail {
  private gmail: gmail_v1.Gmail;
  private tokenPath: string;
  private credentialsPath: string;
  private oAuth2Client: any;

  constructor(tokenPath = './src/google/token.json', credentialsPath = './src/google/credentials.json') {
    this.tokenPath = path.resolve(tokenPath);
    this.credentialsPath = path.resolve(credentialsPath);

    try {
      const auth = this.loadCredentials();
      this.gmail = google.gmail({ version: 'v1', auth });
    } catch (error) {
      logger.warn('Gmail API недоступен:', error);
      this.gmail = null as any;
    }
  }

  private loadCredentials() {
    if (!fs.existsSync(this.tokenPath)) {
      logger.warn('token.json не найден, Google Mail API будет недоступен');
      throw new Error('token.json не найден');
    }

    if (!fs.existsSync(this.credentialsPath)) {
      logger.warn('credentials.json не найден, Google Mail API будет недоступен');
      throw new Error('credentials.json не найден');
    }

    const token = JSON.parse(fs.readFileSync(this.tokenPath, 'utf-8'));
    const { installed } = JSON.parse(fs.readFileSync(this.credentialsPath, 'utf-8'));

    this.oAuth2Client = new google.auth.OAuth2(installed.client_id, installed.client_secret, installed.redirect_uris[0]);

    this.oAuth2Client.setCredentials(token);

    this.oAuth2Client.on('tokens', (tokens: any) => {
      if (tokens.access_token) {
        const currentTokens = JSON.parse(fs.readFileSync(this.tokenPath, 'utf-8'));
        const updatedTokens = { ...currentTokens, ...tokens };
        fs.writeFileSync(this.tokenPath, JSON.stringify(updatedTokens, null, 2));
        logger.info('Токен Gmail API автоматически обновлен');
      }
    });

    return this.oAuth2Client;
  }

  reloadToken(): void {
    try {
      const auth = this.loadCredentials();
      this.gmail = google.gmail({ version: 'v1', auth });
      logger.success('Gmail API успешно переинициализирован');
    } catch (error) {
      logger.error('Ошибка при переинициализации Gmail API:', error);
      throw error;
    }
  }

  private async refreshToken(): Promise<void> {
    try {
      const { credentials } = await this.oAuth2Client.refreshAccessToken();
      this.oAuth2Client.setCredentials(credentials);

      const currentTokens = JSON.parse(fs.readFileSync(this.tokenPath, 'utf-8'));
      const updatedTokens = { ...currentTokens, ...credentials };
      fs.writeFileSync(this.tokenPath, JSON.stringify(updatedTokens, null, 2));

      logger.success('Токен Gmail API успешно автоматически обновлен');
    } catch (error) {
      logger.error('Ошибка при автоматическом обновлении токена Gmail API:', error);
      throw error;
    }
  }

  async getIncomingMails(minutes: number): Promise<any[]> {
    if (!this.gmail) {
      throw new Error('Gmail API не инициализирован. Используйте команду /initgmail для настройки.');
    }

    try {
      const after = Math.floor(Date.now() / 1000) - minutes * 60;

      const res = await this.gmail.users.messages.list({
        userId: 'me',
        q: `after:${after}`
      });

      if (!res.data.messages) return [];

      const messages = await Promise.all(
        res.data.messages.map(async (msg: any) => {
          const full = await this.gmail.users.messages.get({
            userId: 'me',
            id: msg.id!,
            format: 'full'
          });

          const headers = full.data.payload?.headers || [];
          const from = headers.find((h: any) => h.name === 'From')?.value || '';
          const to = headers.find((h: any) => h.name === 'To')?.value || '';
          const subject = headers.find((h: any) => h.name === 'Subject')?.value || '';
          const date = headers.find((h: any) => h.name === 'Date')?.value || '';

          let body = '';
          if (full.data.payload?.body?.data) {
            body = Buffer.from(full.data.payload.body.data, 'base64').toString('utf-8');
          } else if (full.data.payload?.parts) {
            for (const part of full.data.payload.parts) {
              if (part.mimeType === 'text/plain' && part.body?.data) {
                body = Buffer.from(part.body.data, 'base64').toString('utf-8');
                break;
              } else if (part.mimeType === 'text/html' && part.body?.data) {
                body = Buffer.from(part.body.data, 'base64').toString('utf-8');
                break;
              }
            }
          }

          return {
            id: msg.id,
            body,
            from,
            to,
            subject,
            date
          };
        })
      );

      return messages;
    } catch (error: any) {
      if (error.message?.includes('invalid_grant') || error.message?.includes('Token expired')) {
        logger.info('Токен Gmail API истек, попытка автоматического обновления...');
        try {
          await this.refreshToken();
          return await this.getIncomingMails(minutes);
        } catch (refreshError) {
          logger.error('Не удалось автоматически обновить токен Gmail API:', refreshError);
          throw new Error('Не удалось автоматически обновить токен Gmail API');
        }
      }

      logger.error('Ошибка при получении писем:', error.message);
      throw error;
    }
  }

  async getMessageById(messageId: string) {
    if (!this.gmail) {
      throw new Error('Gmail API не инициализирован. Используйте команду /initgmail для настройки.');
    }

    try {
      const message = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });

      const headers = message.data.payload?.headers || [];
      const from = headers.find((h: any) => h.name === 'From')?.value || '';
      const to = headers.find((h: any) => h.name === 'To')?.value || '';
      const subject = headers.find((h: any) => h.name === 'Subject')?.value || '';
      const date = headers.find((h: any) => h.name === 'Date')?.value || '';

      let body = '';
      if (message.data.payload?.body?.data) {
        body = Buffer.from(message.data.payload.body.data, 'base64').toString('utf-8');
      } else if (message.data.payload?.parts) {
        for (const part of message.data.payload.parts) {
          if (part.mimeType === 'text/plain' && part.body?.data) {
            body = Buffer.from(part.body.data, 'base64').toString('utf-8');
            break;
          } else if (part.mimeType === 'text/html' && part.body?.data) {
            body = Buffer.from(part.body.data, 'base64').toString('utf-8');
            break;
          }
        }
      }

      return {
        id: messageId,
        body,
        from,
        to,
        subject,
        date
      };
    } catch (error: any) {
      logger.error(`Ошибка при получении сообщения ${messageId}:`, error.message);
      throw error;
    }
  }

  async searchMails(query: string, maxResults = 10) {
    if (!this.gmail) {
      throw new Error('Gmail API не инициализирован. Используйте команду /initgmail для настройки.');
    }

    try {
      const res = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults
      });

      if (!res.data.messages) return [];

      const messages = await Promise.all(
        res.data.messages.map(async (msg: any) => {
          return await this.getMessageById(msg.id!);
        })
      );

      return messages;
    } catch (error: any) {
      logger.error('Ошибка при поиске писем:', error.message);
      throw error;
    }
  }
}

const gdrive = new GoogleDrive();
const gmail = new GoogleMail();
export { gdrive, gmail };
