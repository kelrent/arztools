import BaseService from '~/structures/BaseService';
import { VKKeyboard } from '~/types';

class KeyboardsService extends BaseService {
  async getKeyboardByPeerId(peerId: number) {
    return this.prisma.keyboards.findUnique({ where: { peerId } });
  }

  async updateKeyboard(id: number, keyboard: VKKeyboard) {
    return this.prisma.keyboards.update({ where: { id }, data: { keyboard, isDeleted: false } });
  }

  async createKeyboard(peerId: number, keyboard: VKKeyboard) {
    return this.prisma.keyboards.create({ data: { peerId, keyboard, isDeleted: false } });
  }

  async updateStatusKeyboard(id: number, isDeleted: boolean) {
    return this.prisma.keyboards.update({
      where: { id },
      data: { isDeleted }
    });
  }
}

export default new KeyboardsService();
