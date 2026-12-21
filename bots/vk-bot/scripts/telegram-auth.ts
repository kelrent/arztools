import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import logger from '~/logger';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { config } from 'dotenv';
import env from 'env-var';

const { get } = env;

config({ path: process.env.NODE_ENV === 'development' ? '.env.development' : '.env.production' });

class TelegramAuth {
    public client: TelegramClient;
    private apiId: number;
    private apiHash: string;

    constructor() {
        this.apiId = get('TG_API_ID').required(true).asInt();
        this.apiHash = get('TG_API_HASH').required(true).asString();

        this.client = new TelegramClient(
            new StringSession(''),
            this.apiId,
            this.apiHash,
            {
                connectionRetries: 5
            }
        );
    }

    private async askPhone(): Promise<string> {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        return new Promise((resolve, reject) => {
            rl.question('Введите номер телефона (с кодом страны, например +7): ', (answer) => {
                rl.close();
                if (!answer.trim()) {
                    reject(new Error('Номер телефона не введен'));
                } else {
                    resolve(answer.trim());
                }
            });
        });
    }

    private async askPassword(): Promise<string> {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        return new Promise((resolve) => {
            rl.question('Введите облачный пароль: ', (answer) => {
                rl.close();
                resolve(answer.trim());
            });
        });
    }

    private async askCode(): Promise<string> {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        return new Promise((resolve, reject) => {
            rl.question('Введите проверочный код: ', (answer) => {
                rl.close();
                if (!answer.trim()) {
                    reject(new Error('Код не введен'));
                } else {
                    resolve(answer.trim());
                }
            });
        });
    }

    public async authenticate(): Promise<void> {
        logger.start('Начинаем авторизацию в Telegram...');

        try {
            await this.client.start({
                phoneNumber: () => this.askPhone(),
                password: () => this.askPassword(),
                phoneCode: () => this.askCode(),
                onError: (err) => {
                    logger.error('Ошибка авторизации:', err);
                    throw err;
                }
            });

            const sessionString = this.client.session.save() as unknown as string;

            const sessionPath = path.join(process.cwd(), 'src/bots/telegram/session.txt');
            fs.writeFileSync(sessionPath, sessionString);

            logger.success('Авторизация успешна!');
            logger.info(`Токен сохранен в: ${sessionPath}`);
            logger.info('Теперь вы можете использовать этот токен в основном боте.');

        } catch (error) {
            logger.error('Ошибка авторизации:', error);
            throw error;
        } finally {
            await this.client.disconnect();
        }
    }

    public async checkExistingSession(): Promise<boolean> {
        const sessionPath = path.join(process.cwd(), 'src/bots/telegram/session.txt');

        if (fs.existsSync(sessionPath)) {
            const existingSession = fs.readFileSync(sessionPath, 'utf8');

            if (existingSession.trim()) {
                logger.info('Найден существующий токен. Проверяем его валидность...');

                try {
                    const testClient = new TelegramClient(
                        new StringSession(existingSession),
                        this.apiId,
                        this.apiHash,
                        { connectionRetries: 1 }
                    );

                    await testClient.start({
                        phoneNumber: async () => '',
                        phoneCode: async () => '',
                        password: async () => '',
                        onError: (err) => {
                            throw err;
                        }
                    });
                    await testClient.disconnect();

                    logger.success('Существующий токен валиден!');
                    return true;
                } catch {
                    logger.warn('Существующий токен недействителен. Требуется повторная авторизация.');
                    return false;
                }
            }
        }

        return false;
    }
}

async function main() {
    const auth = new TelegramAuth();

    process.once('SIGINT', async () => {
        logger.info('Процесс прерван пользователем');
        await auth.client?.disconnect().catch(() => { });
        process.exit(0);
    });

    process.once('SIGTERM', async () => {
        logger.info('Процесс завершен');
        await auth.client?.disconnect().catch(() => { });
        process.exit(0);
    });

    try {
        const hasValidSession = await auth.checkExistingSession();
        if (!hasValidSession) {
            await auth.authenticate();
        }

        logger.success('Готово! Токен готов к использованию.');
    } catch (error) {
        logger.error('Процесс авторизации завершился с ошибкой:', error);
        process.exit(1);
    }
}

main();
