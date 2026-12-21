export class HtmlValidator {
  hasValidLogsTable(html: string): boolean {
    if (!html || html.trim().length === 0) {
      return false;
    }

    const hasTable = html.includes('table.table.table-hover') || html.includes('class="table table-hover"') || html.includes('<table') || html.includes('table-hover');
    const hasTbody = html.includes('<tbody') || html.includes('<tr') || html.includes('tbody');

    return hasTable && hasTbody;
  }

  isEmpty(html: string): boolean {
    return !html || html.trim().length === 0;
  }

  hasErrorMessage(html: string): boolean {
    const errorPatterns = [
      /<div[^>]*class[^>]*error[^>]*>/i,
      /<div[^>]*class[^>]*alert[^>]*>/i,
      /<p[^>]*class[^>]*error[^>]*>/i,
      /<span[^>]*class[^>]*error[^>]*>/i,
      /страница не найдена/i,
      /page not found/i,
      /ошибка сервера/i,
      /server error/i,
      /временно недоступно/i,
      /temporarily unavailable/i,
      /техническое обслуживание/i,
      /maintenance mode/i,
      /ошибка 404/i,
      /ошибка 500/i,
      /error 404/i,
      /error 500/i,
      /логи недоступны/i,
      /logs unavailable/i,
      /нет доступа к логам/i,
      /access denied/i
    ];

    return errorPatterns.some((pattern) => pattern.test(html));
  }

  isSizeValid(html: string): boolean {
    const maxSize = 10 * 1024 * 1024;
    return html.length <= maxSize;
  }

  validate(html: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (this.isEmpty(html)) {
      errors.push('HTML пуст');
      return { valid: false, errors };
    }

    if (!this.isSizeValid(html)) {
      errors.push('HTML слишком большой');
    }

    if (this.hasErrorMessage(html)) {
      if (this.hasValidLogsTable(html)) {
      } else {
        errors.push('HTML содержит сообщение об ошибке');
      }
    }

    if (!this.hasValidLogsTable(html)) {
      errors.push('HTML не содержит валидную таблицу логов');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}
