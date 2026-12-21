export type TTimerState = 'running' | 'paused' | 'finished';
export type TCallback = () => void;

export interface ITimerData {
  label: string;
  startTimestamp: number;
  endTimestamp?: number;
  state: TTimerState;
  totalPausedTime: number;
  totalTime?: number;
  channelsList: string[];
  pauseHistory: Array<IPauseHistory>;
}

export interface IPauseHistory {
  start: number;
  end: number;
}
