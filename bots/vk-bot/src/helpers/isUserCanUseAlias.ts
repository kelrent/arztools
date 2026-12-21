import { getAliasLevel } from '~/forum/alias';

export default async (access: number, alias: string, isAllServers: boolean, isTech: boolean) => {
  const aliasLvl = isAllServers ? 5 : isTech ? 3 : await getAliasLevel(alias);
  if (aliasLvl === undefined) {
    return 'not_found';
  }

  return access >= aliasLvl ? 'access' : 'denined';
};
