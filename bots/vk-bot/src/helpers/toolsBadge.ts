import authService from '~/services/auth.service';

export default async (action: 'add' | 'remove', vkId: number, badgeId: number) => {
  try {
    const user = await authService.getUserByVkId(vkId);
    if (!user) {
      return 1; // Fail (user not found)
    }

    const userBadges: number[] = JSON.parse(user.badges || '[]');

    if (action === 'add') {
      if (!userBadges.includes(badgeId)) {
        userBadges.push(badgeId);
        await authService.updateBadges(vkId, JSON.stringify(userBadges));
        return 3; // Success (badge added)
      }

      return 2; // Warn (user already have this badge)
    }

    if (action === 'remove') {
      const badgeIndex = userBadges.indexOf(badgeId);
      if (badgeIndex !== -1) {
        userBadges.splice(badgeIndex, 1);
        await authService.updateBadges(vkId, JSON.stringify(userBadges));
        return 3; // Success (badge removed)
      }

      return 2; // Warn (user does not have this badge)
    }

    return 1; // Fail (user not found)
  } catch {
    return -1; // Fail (error)
  }
};
