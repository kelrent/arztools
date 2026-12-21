import { IForumStat } from '~/forum/forum-service';

export default (complaints: IForumStat[]) => {
  if (complaints.length === 0) {
    return null;
  }

  return complaints.reduce((oldest, current) => (current.createTime < oldest.createTime ? current : oldest));
};
