import type {Direction} from './input';

interface StickPosition {
  x: number;
  y: number;
  direction?: Direction;
  thumbX: number;
  thumbY: number;
}

interface JoystickCallbacks {
  playing:()=>boolean;
  unlock:()=>void;
  update:(position:StickPosition,cancelled?:boolean)=>void;
}

const center:StickPosition={x:0,y:0,thumbX:0,thumbY:0};
const deadZone=.24;
const diagonalRatio=Math.SQRT2-1;
const turnMargin=1.15;

export function resolveStick(dx:number,dy:number,radius:number,diagonals:boolean,previous?:Direction):StickPosition {
  const distance=Math.hypot(dx,dy);
  if(distance<=radius*deadZone||radius<=0) return center;
  const ax=Math.abs(dx),ay=Math.abs(dy);
  const horizontal=dx<0?'left':'right';
  const vertical=dy<0?'up':'down';
  let direction:Direction=ax>=ay?horizontal:vertical;
  if(previous===horizontal&&ax*turnMargin>=ay) direction=horizontal;
  if(previous===vertical&&ay*turnMargin>=ax) direction=vertical;
  const useX=diagonals?ax>=ay*diagonalRatio:direction===horizontal;
  const useY=diagonals?ay>=ax*diagonalRatio:direction===vertical;
  const scale=Math.min(1,radius/distance);
  return {
    x:useX?Math.sign(dx):0,
    y:useY?Math.sign(dy):0,
    direction,
    thumbX:dx*scale,
    thumbY:dy*scale
  };
}

export class VirtualJoystick {
  private id?:number;
  private originX=0;
  private originY=0;
  private radius=1;
  private dx=0;
  private dy=0;
  private diagonals=false;
  private direction?:Direction;

  private readonly base:HTMLElement;
  private readonly thumb:HTMLElement;
  private readonly callbacks:JoystickCallbacks;

  constructor(base:HTMLElement,thumb:HTMLElement,callbacks:JoystickCallbacks) {
    this.base=base;this.thumb=thumb;this.callbacks=callbacks;
    base.addEventListener('pointerdown',this.down);
    base.addEventListener('pointermove',this.move);
    window.addEventListener('pointerup',e=>this.release(e.pointerId,false),true);
    window.addEventListener('pointercancel',e=>this.release(e.pointerId,true),true);
    base.addEventListener('lostpointercapture',e=>this.release(e.pointerId,true));
  }

  allowDiagonals(value:boolean) {
    if(this.diagonals===value) return;
    this.diagonals=value;
    if(this.id!==undefined) this.refresh();
  }

  clear() {
    if(this.id!==undefined) this.release(this.id,true);
  }

  private down=(e:PointerEvent)=>{
    if(this.id!==undefined||e.button!==0||!this.callbacks.playing()) return;
    e.preventDefault();
    const rect=this.base.getBoundingClientRect();
    this.originX=rect.left+rect.width/2;
    this.originY=rect.top+rect.height/2;
    this.radius=Math.max(1,(rect.width-this.thumb.offsetWidth)/2-4);
    this.id=e.pointerId;
    this.base.setPointerCapture(e.pointerId);
    this.base.dataset.active='';
    this.callbacks.unlock();
    this.move(e);
  };

  private move=(e:PointerEvent)=>{
    if(e.pointerId!==this.id) return;
    e.preventDefault();
    this.dx=e.clientX-this.originX;
    this.dy=e.clientY-this.originY;
    this.refresh();
  };

  private refresh() {
    const position=resolveStick(this.dx,this.dy,this.radius,this.diagonals,this.direction);
    this.direction=position.direction;
    this.show(position);
    this.callbacks.update(position);
  }

  private release(id:number,cancelled:boolean) {
    if(id!==this.id) return;
    this.id=undefined;
    this.direction=undefined;
    delete this.base.dataset.active;
    if(this.base.hasPointerCapture(id)) this.base.releasePointerCapture(id);
    this.show(center);
    this.callbacks.update(center,cancelled);
  }

  private show(position:StickPosition) {
    this.thumb.style.setProperty('--stick-x',position.thumbX+'px');
    this.thumb.style.setProperty('--stick-y',position.thumbY+'px');
  }
}
