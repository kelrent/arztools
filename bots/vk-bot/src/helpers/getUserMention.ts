import { resolveResource } from 'vk-io';
import vk from '~/bots/vk';

export default async (link: string): Promise<number> => {
  if (!link || link.length <= 0) {
    return -1;
  }

  if (/^[1-9]\d{0,9}$/.test(link)) return Number(link);

  const idPattern = /\[id(\d+)\|\@?([^\]]+)\]/i;
  const vkLinkPattern = /(?:https?:\/\/)?(?:www\.)?vk\.(?:com|ru)\/([\w\d_.-]+)/i;

  if (idPattern.test(link)) {
    const matches = link.match(idPattern);
    if (matches) {
      return Number(matches[1]);
    }
  }

  if (vkLinkPattern.test(link)) {
    const matches = link.match(vkLinkPattern);
    if (matches) {
      const username = matches[1];
      try {
        const resolved = await resolveResource({
          api: vk.client.api,
          resource: username
        });
        return resolved ? (resolved.type !== 'user' ? -resolved.id : resolved.id) : -1;
      } catch {
        return -1;
      }
    }
  }

  if (link.startsWith('@')) {
    try {
      const resolved = await resolveResource({
        api: vk.client.api,
        resource: link
      });
      return resolved ? (resolved.type !== 'user' ? -resolved.id : resolved.id) : -1;
    } catch {
      return -1;
    }
  }

  return -1;
};
