import { IPauseHistory, ITimerData, TCallback, TTimerState } from '~/types';

class Timers {
  public readonly startTimestamp!: number;
  public endTimestamp?: number;
  public state: TTimerState = 'running';
  public totalPausedTime = 0;
  public pauseTimestamp?: number;
  public channelsList: string[] = [];
  public pauseHistory: IPauseHistory[] = [];
  public autoStopTimeout?: ReturnType<typeof setTimeout>;

  constructor(public readonly label: string) {
    const existingTimer = Timer.get(label);
    if (existingTimer) {
      return existingTimer;
    }

    this.startTimestamp = Date.now();
    Timer.set(label, this);
  }

  stop() {
    if (this.state === 'finished') {
      throw new Error('Timer is already finished');
    }

    this.clearAutoStop();
    this.endTimestamp = Date.now();
    this.state = 'finished';

    const totalTime = this.calculateTime(this.startTimestamp, this.endTimestamp) - this.totalPausedTime;

    return this.getData(totalTime);
  }

  activity() {
    if (this.state === 'finished') {
      return this.calculateTime(this.startTimestamp, this.endTimestamp) - this.totalPausedTime;
    }

    if (this.state === 'paused') {
      return this.calculateTime(this.startTimestamp) - this.totalPausedTime - this.calculatePauseTime();
    }

    return this.calculateTime(this.startTimestamp) - this.totalPausedTime;
  }

  pause(onPause?: TCallback) {
    if (this.state !== 'running') {
      throw new Error('Cannot pause a timer that is not running');
    }

    if (this.pauseTimestamp) {
      throw new Error('Timer is already paused');
    }

    this.pauseTimestamp = Date.now();

    this.state = 'paused';
    if (onPause) onPause();
  }

  resume(onResume?: TCallback) {
    if (this.state !== 'paused') {
      throw new Error('Cannot resume a timer that is not paused');
    }

    const pauseTime = this.pauseTimestamp;
    if (!pauseTime) throw new Error('Timer is not paused');

    const duration = this.calculateTime(pauseTime);
    this.totalPausedTime += duration;
    this.pauseTimestamp = undefined;
    this.pauseHistory.push({ start: pauseTime, end: Date.now() });

    this.state = 'running';
    if (onResume) onResume();

    return duration;
  }

  getTotalPausedTime() {
    const activePause = this.pauseTimestamp;
    const totalPaused = this.totalPausedTime;
    return activePause ? totalPaused + this.calculateTime(activePause) : totalPaused;
  }

  addChannel(channelId: string) {
    if (!this.channelsList.includes(channelId)) {
      this.channelsList.push(channelId);
    }

    return this;
  }

  autoStop(duration: number, onStop?: TCallback) {
    this.clearAutoStop();
    this.autoStopTimeout = setTimeout(() => {
      this.stop();
      if (onStop) onStop();
    }, duration * 1000);
    return this;
  }

  private clearAutoStop() {
    if (this.autoStopTimeout) {
      clearTimeout(this.autoStopTimeout);
      this.autoStopTimeout = undefined;
    }
  }

  private calculateTime(start: number, end: number = Date.now()) {
    return Math.floor((end - start) / 1000);
  }

  private calculatePauseTime() {
    return this.pauseTimestamp ? this.calculateTime(this.pauseTimestamp) : 0;
  }

  private getData(totalTime: number): ITimerData {
    return {
      label: this.label,
      startTimestamp: this.startTimestamp,
      state: this.state,
      totalPausedTime: this.totalPausedTime,
      endTimestamp: this.endTimestamp,
      totalTime,
      channelsList: this.channelsList,
      pauseHistory: this.pauseHistory
    };
  }
}

const Timer = new Map<string, Timers>();

export { Timers, Timer };
