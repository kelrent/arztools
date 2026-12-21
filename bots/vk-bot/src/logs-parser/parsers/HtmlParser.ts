import { Window, IElement } from 'happy-dom';

export class HtmlParser {
  private windowPool: Window[] = [];
  private readonly maxPoolSize = 5;

  private getWindow(): Window {
    if (this.windowPool.length > 0) {
      return this.windowPool.pop()!;
    }

    return new Window();
  }

  private releaseWindow(window: Window): void {
    try {
      window.document.body.innerHTML = '';

      if (this.windowPool.length < this.maxPoolSize) {
        this.windowPool.push(window);
      }
    } catch {}
  }

  parseLogsTable(html: string): IElement[] {
    const window = this.getWindow();

    try {
      window.document.body.innerHTML = html;

      const tbody = window.document.querySelector('table.table.table-hover > tbody');
      if (!tbody || tbody.children.length === 0) {
        return [];
      }

      const elements = Array.from(window.document.querySelectorAll('table.table.table-hover > tbody > tr'));

      return elements;
    } finally {
      this.releaseWindow(window);
    }
  }

  getMaxPage(html: string): number {
    const window = this.getWindow();

    try {
      window.document.body.innerHTML = html;

      const lastPageElement = window.document.querySelector('.page-item:last-child')?.previousElementSibling;
      const pageText = lastPageElement?.textContent?.trim();

      return pageText ? parseInt(pageText, 10) : 1;
    } finally {
      this.releaseWindow(window);
    }
  }

  extractText(element: IElement | null): string {
    return element?.textContent?.trim() ?? '';
  }
}
