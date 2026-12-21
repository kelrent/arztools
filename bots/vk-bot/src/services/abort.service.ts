import logger from '~/logger';
import BaseService from '~/structures/BaseService';

interface AbortableOperation {
  id: string;
  controller: AbortController;
  createdAt: Date;
  metadata?: Record<string, any>;
}

class AbortService extends BaseService {
  private activeOperations: Map<string, AbortableOperation> = new Map();

  createOperation(id: string, metadata?: Record<string, any>): AbortController {
    if (this.activeOperations.has(id)) {
      this.abortOperation(id);
    }

    const controller = new AbortController();
    const operation: AbortableOperation = {
      id,
      controller,
      createdAt: new Date(),
      metadata
    };

    this.activeOperations.set(id, operation);

    return controller;
  }

  abortOperation(id: string): boolean {
    const operation = this.activeOperations.get(id);

    if (operation) {
      try {
        operation.controller.abort();
        this.activeOperations.delete(id);
        return true;
      } catch (error) {
        logger.error(`Ошибка при отмене операции '${id}':`, error);
        return false;
      }
    }

    return false;
  }

  hasOperation(id: string): boolean {
    return this.activeOperations.has(id);
  }

  getOperation(id: string): AbortableOperation | null {
    return this.activeOperations.get(id) || null;
  }

  deleteOperation(id: string): void {
    const operation = this.activeOperations.get(id);
    if (operation) {
      this.activeOperations.delete(id);
    }
  }

  deleteAllOperations(): void {
    this.activeOperations.clear();
  }

  getAllOperations(): AbortableOperation[] {
    return Array.from(this.activeOperations.values());
  }
}

export default new AbortService();
