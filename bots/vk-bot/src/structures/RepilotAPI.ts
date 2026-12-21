import axios, { AxiosInstance } from 'axios';
import logger from '~/logger';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { PROXY_ADDRESS } from '~/envs';

interface IRepilotAnswerSuccess {
  success: true;
  time: number;
  query: string;
  question: string;
  answer: string;
  date: number;
  score: number;
}

interface IRepilotAnswerFailure {
  success: false;
  time: number;
  query: string;
}

type IRepilotAnswer = IRepilotAnswerSuccess | IRepilotAnswerFailure;

class RepilotAPI {
  private instance: AxiosInstance;
  private proxyAgent: HttpsProxyAgent<string> | undefined = undefined;

  constructor() {
    if (process.env.NODE_ENV === 'development') {
      this.proxyAgent = new HttpsProxyAgent(PROXY_ADDRESS);
    }

    this.instance = axios.create({
      baseURL: 'http://localhost:8000',
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      httpAgent: this.proxyAgent,
      httpsAgent: this.proxyAgent
    });
  }

  async findSimilarReport(project: string, question: string): Promise<IRepilotAnswer> {
    try {
      const { data } = await this.instance.get<IRepilotAnswer>('/repilot', {
        params: { p: project, q: question }
      });
      return data;
    } catch (error) {
      logger.error(error);
      return {
        success: false,
        time: 0,
        query: question
      };
    }
  }
}

export default new RepilotAPI();
