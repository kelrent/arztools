import BaseCommand from '~/structures/BaseCommand';
import BaseButton from '~/structures/BaseButton';
import { UsersUserFull } from 'vk-io/lib/api/schemas/objects';
import { IAuthUser, IToolsUser, IAdminUser, ILeadersUser } from '~/types';
import { QuestionParams } from 'vk-io-question';
import { KeyboardBuilder } from 'vk-io';
import { ITechAdmin } from './tech.types';
import { UsersVK } from '@generated/prisma';

interface IUserdata {
  /** Класс пользователя VK бота */
  botUser: UsersVK | null;
  /** Класс пользователя Arizona Auth */
  authUser: IAuthUser | null;
  /** Класс пользователя скрипта (игровой аккаунт) */
  toolsUser: IToolsUser | null;
  /** Класс пользователя Arizona Admins */
  adminUser: IAdminUser | null;
  /** Класс пользователя VK */
  userInfoVK: UsersUserFull | null;
  /** Класс пользователя Tech System */
  techUser: ITechAdmin | null;
  /** Класс пользователя Arizona Leaders */
  leaderUser: ILeadersUser | null;
  /** Аргументы команды */
  args: string[];
  /** Префикс команды */
  sign: string;
  /** Название команды без префикса */
  cmdName: string;
  /** Только команда (без аргументов) */
  cmdOnly: string;
  /** Класс команды */
  cmd: BaseCommand | null;
  /** Класс кнопки */
  button: BaseButton | null;
  /** Название кнопки */
  buttonName: string;
  /** Имя пользователя */
  vkName: string;
}

declare module 'vk-io' {
  interface MessageContext {
    /** Пользовательские данные */
    userdata: IUserdata;
    /** Вопрос пользователю */
    question: (message: string, params?: QuestionParams) => Promise<MessageContext>;
  }

  interface MessageEventContext {
    /** Пользовательские данные */
    userdata: IUserdata;
  }
}

declare global {
  namespace PrismaJson {
    type Transfer = {
      status: boolean;
      limit: number;
      server: number;
      count: number;
      users: object;
    };

    interface ICoutingLevel {
      ban: number;
      jail: number;
      mute: number;
      warn: number;
      online: number;
      report: number;
    }

    type Scores = {
      tax: Record<string | number, number>;
      status: boolean;
      counting: Record<string | number, ICoutingLevel>;
    };

    type InfoUpLevel = Record<
      string | number,
      {
        days: number;
        reputation: number;
      }
    >;

    type Password = Record<number | string, number>;

    type Buttons = {
      buttons: KeyboardBuilder;
    };
  }
}
