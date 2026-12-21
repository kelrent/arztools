import { IElement } from 'happy-dom';
import { LogEntry, LogData, LogIp } from '../types';
import { TypeDetector } from './TypeDetector';
import { HtmlParser } from './HtmlParser';

export class LogParser {
  constructor(
    private typeDetector: TypeDetector,
    private htmlParser: HtmlParser
  ) { }

  parseLog(element: IElement): LogEntry {
    const raw = this.htmlParser.extractText(element.children[1]);
    const type = this.typeDetector.detectType(raw);
    const date = this.htmlParser.extractText(element.children[0]);
    const data = this.extractLogData(element);

    return { type, raw, data, date };
  }

  private extractLogData(element: IElement): LogData[] {
    const nicknames = this.extractNicknames(element);
    const dataCell = element.children[2];
    const ips = this.extractIps(element);

    const hiddenBlocks = Array.from(dataCell.querySelectorAll('.app__hidden'));
    const allCodeElements = Array.from(dataCell.querySelectorAll('code'));

    const playerMarkers: number[] = [];
    allCodeElements.forEach((codeEl, idx) => {
      const strongEl = codeEl.querySelector('strong');
      if (strongEl) {
        const text = this.htmlParser.extractText(strongEl);
        if (/^I{1,3}:$/.test(text)) {
          playerMarkers.push(idx);
        }
      }
    });

    return nicknames.map((nickname, i): LogData => {
      let rawData: [string, string][];

      if (hiddenBlocks[i]) {
        const listItems = hiddenBlocks[i].querySelectorAll('ul > li');
        const hiddenData = Array.from(listItems).map((li): [string, string] => {
          const text = this.htmlParser.extractText(li);
          const [k, ...vs] = text.split(/\s*:\s*/);
          return [k.trim(), vs.join(':').trim()];
        });

        const buttonElement = hiddenBlocks[i].previousElementSibling;
        const AZItem = buttonElement?.previousElementSibling;
        const bankItem = AZItem?.previousElementSibling;
        const moneyItem = bankItem?.previousElementSibling;

        rawData = [
          ["Деньги", this.htmlParser.extractText(moneyItem)],
          ["Банк", this.htmlParser.extractText(bankItem)],
          ["Донат", this.htmlParser.extractText(AZItem)],
          ...hiddenData,
        ];
      } else {
        const markerIdx = playerMarkers[i];
        const startIdx = markerIdx + 1;
        const values = allCodeElements.slice(startIdx, startIdx + 4).map(el => this.htmlParser.extractText(el));

        rawData = [
          ['Деньги', values[0] || '0'],
          ['Банк', values[1] || '0'],
          ['Донат', values[2] || '0'],
          ['Админка', values[3] || '0']
        ];
      }

      const parsedData = this.parseRawData(rawData);

      return {
        nickname,
        raw_data: rawData,
        parsed_data: {
          uid: parsedData.uid,
          money: parsedData.money,
          bank: parsedData.bank,
          az: parsedData.az,
          vccoin: parsedData.vccoin,
          ba1: parsedData.ba1,
          ba2: parsedData.ba2,
          ba3: parsedData.ba3,
          ba4: parsedData.ba4,
          ba5: parsedData.ba5,
          ba6: parsedData.ba6,
          depozit: parsedData.depozit,
          admlvl: parsedData.admlvl
        },
        ip: ips[i] ?? { regIp: "255.255.255.255", lastIp: "255.255.255.255" }
      };
    });
  }

  private extractNicknames(element: IElement): string[] {
    return Array.from(element.children[1].querySelectorAll('a')).map((v) => this.htmlParser.extractText(v));
  }

  private extractIps(element: IElement): LogIp[] {
    return Array.from(element.querySelectorAll('.table-ip')).map((tIp) => {
      const ipElements = tIp.querySelectorAll('a span');
      const last = ipElements[0];
      const reg = ipElements[1];

      return {
        regIp: this.htmlParser.extractText(reg),
        lastIp: this.htmlParser.extractText(last)
      };
    });
  }

  private parseRawData(data: [string, string][]): LogData["parsed_data"] {
    const result: LogData["parsed_data"] = {};

    const clearNumber = (sum: string) => {
      const num = Number(sum.replace(/,/g, ''));
      return isNaN(num) ? undefined : num;
    };

    for (const [key, value] of data) {
      switch (true) {
        case key === 'Деньги':
          result.money = clearNumber(value);
          break;
        case key === 'Банк':
          result.bank = clearNumber(value);
          break;
        case key === 'Донат':
          result.az = clearNumber(value);
          break;
        case key === 'ID аккаунта':
          result.uid = clearNumber(value);
          break;
        case key === 'VC$':
          result.vccoin = clearNumber(value);
          break;
        case /^Доп\. счёт №\d/.test(key):
          const strNum = key.match(/\d+/)?.[0];
          if (strNum) {
            const num = Number(strNum) as 1 | 2 | 3 | 4 | 5 | 6;
            result[`ba${num}`] = clearNumber(value);
          }

          break;
        case key === 'Депозит':
          result.depozit = clearNumber(value);
          break;
        case ['Админка', 'Уровень администрирования'].includes(key):
          result.admlvl = clearNumber(value);
          break;
      }
    }

    return result;
  }
}
