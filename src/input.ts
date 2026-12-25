import {PracticeCode} from './practice.ts';

export type Direction = 'up'|'down'|'left'|'right';
export type Key = Direction|'action';
const bindings: Record<string,Key> = {
  ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down',
  ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', Space:'action'
};

export class Controls {
  private held = new Map<string|number,Key>();
  private pressed = new Set<Key>();
  private order: Key[] = [];
  private practice = new PracticeCode();

  constructor(private pause:()=>void, private unlock:()=>void, private playing:()=>boolean, private enablePractice:()=>void) {
    addEventListener('keydown', this.keyDown);
    addEventListener('keyup', e => this.held.delete(e.code));
    document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach(button => {
      button.addEventListener('pointerdown', e => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        this.unlock();
        this.press(e.pointerId, button.dataset.control as Key);
      });
      const up = (e:PointerEvent) => this.held.delete(e.pointerId);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
      button.addEventListener('contextmenu', e => e.preventDefault());
    });
  }

  private keyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!e.repeat && this.practice.press(e.key)) this.enablePractice();
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) this.pause();
      return;
    }
    const key = bindings[e.code];
    if (!key || !this.playing()) return;
    e.preventDefault();
    if (!e.repeat) {
      this.unlock();
      this.press(e.code,key);
    }
  };

  private press(id:string|number, key:Key) {
    if (!this.down(key)) this.pressed.add(key);
    this.held.set(id,key);
    this.order = [key,...this.order.filter(previous=>previous!==key)];
  }

  down(key:Key) {return Array.from(this.held.values()).includes(key);}
  tap(key:Key) {return this.pressed.delete(key);}
  direction() {return this.order.find(key => key !== 'action' && (this.down(key) || this.pressed.has(key)));}
  directionTap():Direction|undefined {
    return this.order.find((key):key is Direction=>key!=='action'&&this.pressed.has(key));
  }
  get x() {return Number(this.down('right')) - Number(this.down('left'));}
  get y() {return Number(this.down('down')) - Number(this.down('up'));}
  endStep() {this.pressed.clear();}
  clear() {this.held.clear(); this.pressed.clear(); this.order=[];}
}

export function defaultTouch() {
  const primaryTouch = matchMedia('(pointer: coarse)').matches;
  const mobileHint = (navigator as Navigator & {userAgentData?:{mobile:boolean}}).userAgentData?.mobile;
  const tablet = /Android|iPad|iPhone|Mobile/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return primaryTouch && (mobileHint === true || tablet || matchMedia('(hover: none) and (max-width: 900px)').matches);
}
