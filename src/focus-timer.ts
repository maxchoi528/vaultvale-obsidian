import { FocusSessionState } from './types';

export class CampfireFocusController {
  private state: FocusSessionState;
  private timerId: number | null = null;
  private onChange: (state: FocusSessionState) => void;
  private onComplete: (state: FocusSessionState) => void;

  constructor(
    initialCompleted: number,
    initialSparks: number,
    onChange: (state: FocusSessionState) => void,
    onComplete: (state: FocusSessionState) => void
  ) {
    this.state = {
      running: false,
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      completedSessions: initialCompleted,
      focusSparks: initialSparks
    };
    this.onChange = onChange;
    this.onComplete = onComplete;
  }

  getState(): FocusSessionState {
    return { ...this.state };
  }

  setDuration(minutes: number): void {
    if (this.state.running) return;
    this.state.durationMinutes = minutes;
    this.state.remainingSeconds = minutes * 60;
    this.onChange(this.getState());
  }

  toggle(): void {
    if (this.state.running) {
      this.pause();
    } else {
      this.start();
    }
  }

  start(): void {
    if (this.state.running) return;
    if (this.state.remainingSeconds <= 0) {
      this.state.remainingSeconds = this.state.durationMinutes * 60;
    }
    this.state.running = true;
    this.onChange(this.getState());
    this.timerId = window.setInterval(() => {
      if (this.state.remainingSeconds > 1) {
        this.state.remainingSeconds -= 1;
        this.onChange(this.getState());
      } else {
        this.completeSession();
      }
    }, 1000);
  }

  pause(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.state.running = false;
    this.onChange(this.getState());
  }

  reset(): void {
    this.pause();
    this.state.remainingSeconds = this.state.durationMinutes * 60;
    this.onChange(this.getState());
  }

  completeSession(): void {
    this.pause();
    this.state.remainingSeconds = this.state.durationMinutes * 60;
    this.state.completedSessions += 1;
    this.state.focusSparks += Math.max(10, this.state.durationMinutes);
    const snapshot = this.getState();
    this.onChange(snapshot);
    this.onComplete(snapshot);
  }

  destroy(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
