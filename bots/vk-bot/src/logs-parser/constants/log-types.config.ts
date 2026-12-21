import { TypeFilters, LogTypePattern } from '../types';

export const LOG_TYPE_PATTERNS: ReadonlyArray<LogTypePattern> = [
  { pattern: /вышел с сервера/, type: 'disconnect', priority: 1 },
  { pattern: /авторизовался/, type: 'login', priority: 1 },
  { pattern: /вылетел в Вайс Сити/, type: 'flight_to_vicecity', priority: 2 },
  { pattern: /Начисление налога/, type: 'property_tax', priority: 2 },
  { pattern: /ответил на репорт/, type: 'report_answer', priority: 1 },
  { pattern: /тихо кикнул/, type: 'skick', priority: 2 },
  { pattern: /кикнул/, type: 'kick', priority: 1 },
  { pattern: /получил админ-зарплату/, type: 'admin_salary_add', priority: 1 },
  { pattern: /заблокировал репорт/, type: 'rmute', priority: 1 },
  { pattern: /забанил игрока/, type: 'ban', priority: 1 },
  { pattern: /забанил игрока по [Ii][Pp]/, type: 'ban', priority: 1 },
  { pattern: /выдал мут/, type: 'mute', priority: 1 },
  { pattern: /разбанил игрока/, type: 'unban', priority: 1 },
  { pattern: /посадил в деморган/, type: 'jail', priority: 1 },
  { pattern: /уровень администратора/, type: 'makeadmin', priority: 1 },
  { pattern: /лидерку организации/, type: 'makeleader', priority: 2 },
  { pattern: /верифицировал имущество/, type: 'property_confirmation', priority: 1 },
  { pattern: /выдал.*варн/, type: 'warn', priority: 1 },
  { pattern: /написал в общий чат/, type: 'ao_chat', priority: 1 },
  { pattern: /ответил \(\/pm\) игроку/, type: 'pm', priority: 2 },
  { pattern: /ответил \w+, текст:/, type: 'pm', priority: 1 },
  { pattern: /отклоняет залог на разбан игрока/, type: 'deposit_unban_refusal', priority: 1 },
  { pattern: /одобряет залог на разбан игрока/, type: 'deposit_unban_approve', priority: 1 },
  { pattern: /получил антидеморган талоны.*ыдал/, type: 'talon_anti_demoragn_add', priority: 1 },
  { pattern: /получил антимут талоны.*ыдал/, type: 'talon_anti_mute_add', priority: 1 },
  { pattern: /получил талоны антитюрьмы.*ыдал/, type: 'talon_anti_jail_add', priority: 1 },
  { pattern: /получил анти-варн талоны.*ыдал/, type: 'anti_warn_add', priority: 1 },
  { pattern: /выдал игроку.*лидерку организации/, type: 'makeleader', priority: 1 },
  { pattern: /назначил.*лидером частной организации/, type: 'private_fraction_makeleader', priority: 1 },
  { pattern: /начал следить за/, type: 'recon', priority: 1 }
];

export const INVALID_LOG_TYPES: ReadonlyArray<{
  type: TypeFilters | 'unknown';
  condition: (raw: string) => boolean;
}> = [
    {
      type: 'property_tax',
      condition: () => true
    },
    {
      type: 'login',
      condition: (raw: string) => raw.includes('Тип клиента: none')
    },
    {
      type: 'flight_to_vicecity',
      condition: () => true
    },
    {
      type: 'disconnect',
      condition: (raw: string) => !raw.includes('авторизация: Есть')
    }
  ];
