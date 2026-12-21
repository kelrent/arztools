import { IForumServer, IForumServerComplaintsSection } from './forum-service';
import { AllowArray } from './types';
import forumService from '~/services/forum.service';

export interface AliasServer {
  server: IForumServer;
  aliases: [string, IForumServerComplaintsSection][];
}

export const getServersAliases = async () => {
  const srvs: AliasServer[] = [];

  const isAlias = (name: string, alias: AllowArray<string>) => {
    const aliases = Array.isArray(alias) ? alias : [alias];
    for (const alias of aliases) {
      const regexp = new RegExp(alias, 'i');
      if (regexp.test(name)) {
        return true;
      }
    }
    return;
  };

  const [servers, aliases] = await Promise.all([forumService.getForum(), forumService.getAliases()]);
  for (const forum of servers) {
    const aliasesArr: [string, IForumServerComplaintsSection][] = [];
    srvs.push({
      server: {
        type: forum.type,
        name: forum.name,
        url: forum.mainUrl,
        techUrl: forum.techUrl,
        number: forum.number
      },
      aliases: aliasesArr
    });
    for (const section of forum.forumSections) {
      for (const alias of aliases) {
        if (isAlias(section.name, alias.value as string[])) {
          if (Array.isArray(alias.name)) {
            for (const v of Object.values(alias.name)) {
              aliasesArr.push([v as string, section]);
            }
          }
        }
      }
    }
  }
  return srvs;
};

export const getAliasLevel = async (alias: string) => {
  const aliases = await forumService.getAliases();
  const find = aliases.find((_alias) => Array.isArray(_alias.name) && _alias.name.includes(alias));

  return find?.level;
};

export let formatedAliases: AliasServer[] = [];
export const updateAliases = async () => {
  formatedAliases = await getServersAliases();
};
