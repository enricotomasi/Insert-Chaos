import {PracticeCode} from './practice.ts';
import {VirtualJoystick} from './joystick.ts';

export type Direction = 'up'|'down'|'left'|'right';
export type Key = Direction|'action';
const bindings: Record<string,Key> = {
  ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down',
  ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', Space:'action'
};

export class Controls {
  private held=new Map<string,Key>();
  private pressed=new Set<Key>();
  private order:Key[]=[];
  private practice=new PracticeCode();
  private joystick:VirtualJoystick;
  private stickX=0;
  private stickY=0;
  private stickDirection?:Direction;
  private stickPressed?:Direction;
  private action=document.querySelector<HTMLButtonElement>('[data-control=action]')!;
  private actionId?:number;
  private actionPressed=false;

  constructor(private pause:()=>void, private unlock:()=>void, private playing:()=>boolean, private enablePractice:()=>void) {
    addEventListener('keydown',this.keyDown);
    addEventListener('keyup',e=>this.held.delete(e.code));
    this.joystick=new VirtualJoystick(
      document.getElementById('joystick')!,
      document.getElementById('joystick-thumb')!,
      {playing,unlock,update:(position,cancelled)=>{
        const {x,y,direction}=position;
        this.stickX=x;
        this.stickY=y;
        if(direction&&direction!==this.stickDirection) {
          this.stickPressed=direction;
          this.prioritize(direction);
        }
        this.stickDirection=direction;
        if(cancelled) this.stickPressed=undefined;
      }}
    );

    this.action.addEventListener('pointerdown',this.actionDown);
    window.addEventListener('pointerup',e=>this.releaseAction(e.pointerId,false),true);
    window.addEventListener('pointercancel',e=>this.releaseAction(e.pointerId,true),true);
    this.action.addEventListener('lostpointercapture',e=>this.releaseAction(e.pointerId,true));

    const touch=document.getElementById('touch')!;
    for(const event of ['contextmenu','dblclick','gesturestart','gesturechange','wheel']) {
      touch.addEventListener(event,e=>e.preventDefault(),{passive:false});
    }
  }

  private keyDown=(e:KeyboardEvent)=>{
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    if(!e.repeat&&this.practice.press(e.key)) this.enablePractice();
    if(e.code==='Escape'||e.code==='KeyP') {
      if(!e.repeat) this.pause();
      return;
    }
    const key=bindings[e.code];
    if(!key||!this.playing()) return;
    e.preventDefault();
    if(!e.repeat) {
      this.unlock();
      this.press(e.code,key);
    }
  };

  private actionDown=(e:PointerEvent)=>{
    if(this.actionId!==undefined||e.button!==0||!this.playing()) return;
    e.preventDefault();
    this.actionId=e.pointerId;
    this.actionPressed=true;
    this.action.setPointerCapture(e.pointerId);
    this.action.dataset.active='';
    this.unlock();
  };

  private releaseAction(id:number,cancelled:boolean) {
    if(id!==this.actionId) return;
    this.actionId=undefined;
    delete this.action.dataset.active;
    if(this.action.hasPointerCapture(id)) this.action.releasePointerCapture(id);
    if(cancelled) this.actionPressed=false;
  }

  private press(id:string,key:Key) {
    if(!this.down(key)) this.pressed.add(key);
    this.held.set(id,key);
    this.prioritize(key);
  }

  private prioritize(key:Key) {
    this.order=[key,...this.order.filter(previous=>previous!==key)];
  }

  allowDiagonals(value:boolean) {this.joystick.allowDiagonals(value);}

  down(key:Key) {
    if(Array.from(this.held.values()).includes(key)) return true;
    switch(key) {
      case 'action': return this.actionId!==undefined;
      case 'left': return this.stickX<0;
      case 'right': return this.stickX>0;
      case 'up': return this.stickY<0;
      case 'down': return this.stickY>0;
    }
  }

  private justPressed(key:Key) {
    return this.pressed.has(key)||this.stickPressed===key||(key==='action'&&this.actionPressed);
  }

  tap(key:Key) {
    const tapped=this.justPressed(key);
    this.pressed.delete(key);
    if(key===this.stickPressed) this.stickPressed=undefined;
    if(key==='action') this.actionPressed=false;
    return tapped;
  }

  direction() {
    return this.order.find(key=>key!=='action'&&(this.down(key)||this.justPressed(key)));
  }

  directionTap():Direction|undefined {
    return this.order.find((key):key is Direction=>key!=='action'&&this.justPressed(key));
  }

  get x() {return Number(this.down('right'))-Number(this.down('left'));}
  get y() {return Number(this.down('down'))-Number(this.down('up'));}

  endStep() {
    this.pressed.clear();this.stickPressed=undefined;this.actionPressed=false;
  }

  clear() {
    this.joystick.clear();
    if(this.actionId!==undefined) this.releaseAction(this.actionId,true);
    this.held.clear();this.order=[];this.endStep();
  }
}

export function defaultTouch() {
  const primaryTouch=matchMedia('(pointer: coarse)').matches;
  const mobileHint=(navigator as Navigator & {userAgentData?:{mobile:boolean}}).userAgentData?.mobile;
  const tablet=/Android|iPad|iPhone|Mobile/i.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  return primaryTouch&&(mobileHint===true||tablet||matchMedia('(hover: none) and (max-width: 900px)').matches);
}
