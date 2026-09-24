import { idleInput, type Input, type Shape } from './game';

export class Controls {
  private keys = new Set<string>();
  private pointers = new Map<number, string>();
  private jump = false;
  private shape?: Shape;
  constructor(private onCommand: (command: string) => void, private isPlaying: () => boolean) {
    const movement = ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'KeyW', 'ArrowUp', 'Space'];
    window.addEventListener('keydown', e => {
      const target = e.target as HTMLElement;
      if (target.matches('input, select, textarea') || ((e.code === 'Space' || e.code === 'Enter') && target.closest('button'))) return;
      if ([...movement, 'Digit1', 'Digit2', 'Digit3', 'Escape', 'KeyR', 'KeyP', 'KeyM'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'KeyP') return this.onCommand('pause');
      if (e.code === 'KeyR') return this.onCommand('restart');
      if (e.code === 'KeyM') return this.onCommand('mute');
      if (!this.isPlaying()) { if (e.code === 'Enter' || e.code === 'Space') this.onCommand('start'); return; }
      this.keys.add(e.code);
      if (['KeyW', 'ArrowUp', 'Space'].includes(e.code)) this.jump = true;
      const shape = ({ Digit1: 'square', Digit2: 'circle', Digit3: 'triangle' } as const)[e.code as 'Digit1'];
      if (shape) this.shape = shape;
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach(button => {
      button.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (!this.isPlaying()) return;
        button.setPointerCapture(e.pointerId);
        const action = button.dataset.control!;
        this.pointers.set(e.pointerId, action); button.classList.add('held');
        if (action === 'jump') this.jump = true;
        if (['square', 'circle', 'triangle'].includes(action)) this.shape = action as Shape;
      });
      const release = (e: PointerEvent) => {
        this.pointers.delete(e.pointerId);
        if (![...this.pointers.values()].includes(button.dataset.control!)) button.classList.remove('held');
      };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
      // Keyboard and assistive technology activation of shape buttons.
      button.addEventListener('click', e => {
        const action = button.dataset.control!;
        if (e.detail === 0 && this.isPlaying() && ['square', 'circle', 'triangle'].includes(action)) this.shape = action as Shape;
      });
    });
  }
  read(): Input {
    const touch = new Set(this.pointers.values()), input = idleInput();
    input.left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || touch.has('left');
    input.right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || touch.has('right');
    input.jump = this.jump; input.shape = this.shape;
    this.jump = false; this.shape = undefined; return input;
  }
  clear() {
    this.keys.clear(); this.pointers.clear(); this.jump = false; this.shape = undefined;
    document.querySelectorAll('.held').forEach(el => el.classList.remove('held'));
  }
}
