import {pixelIcon} from './art';
import {chapters} from './config';
import {defaultTouch} from './input';
import type {GameState} from './state';

const el = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const number=(n:number,digits:number)=>String(n).padStart(digits,'0');
export const read = (key:string)=>{try{return localStorage.getItem('insert-chaos.'+key);}catch{return null;}};
export const save = (key:string,value:string)=>{try{localStorage.setItem('insert-chaos.'+key,value);}catch{/* Storage may be disabled. */}};

export interface Panel {
  view:string; heading:string; kicker?:string; text?:string; icon?:string; record?:boolean;
  primary?:[string,()=>void]; secondary?:[string,()=>void]; guide?:boolean;
}

export class Interface {
  private panel=el('panel');
  private guide=el('guide');
  private heading=el('heading');
  private description=el('description');
  private illustration=el('illustration');
  private primary=el<HTMLButtonElement>('primary');
  private secondary=el<HTMLButtonElement>('secondary');
  private touch=el('touch');
  private touchToggle=el<HTMLButtonElement>('touch-toggle');
  private readonly touchDevice=defaultTouch();
  private touchEnabled=read('touch')!=='off';

  constructor(pause:()=>void, sound:(enable:boolean)=>void, clear:()=>void) {
    el('pause').onclick=pause;
    const audio=el<HTMLButtonElement>('sound');
    const sync=(enabled:boolean)=>{
      audio.textContent='SUONO '+(enabled?'ON':'OFF');
      audio.setAttribute('aria-pressed',String(enabled));sound(enabled);
    };
    sync(read('sound')!=='off');
    audio.onclick=()=>{
      const next=audio.getAttribute('aria-pressed')!=='true';
      sync(next);save('sound',next?'on':'off');
    };
    this.touchToggle.hidden=!this.touchDevice;
    this.touchToggle.onclick=()=>{
      this.touchEnabled=!this.touchEnabled;
      save('touch',this.touchEnabled?'on':'off');clear();this.syncTouch();
    };
    this.syncTouch();
  }

  private syncTouch(){
    this.touch.hidden=!this.touchDevice || !this.touchEnabled || !this.panel.hidden;
    this.touchToggle.textContent='TOUCH '+(this.touchEnabled?'ON':'OFF');
    this.touchToggle.setAttribute('aria-pressed',String(this.touchEnabled));
  }

  update(state:GameState, showHud:boolean) {
    el('hud').hidden=!showHud;
    el('pause').hidden=!showHud;
    el('score').textContent=number(state.score,6);
    el('lives').textContent=state.infiniteLives?'∞':String(state.lives);
    el('stage').textContent=number(state.stage+1,2);
    el('cycle').textContent=number(state.cycle,2);
    el('high').textContent=number(state.record,6);
  }

  notice(value:string) {
    const notice=el('notice');notice.textContent=value;notice.hidden=!value;
  }

  tip(value:string) {
    const tip=el('tip');tip.textContent=value;tip.hidden=!value;
  }

  show(data?:Panel) {
    this.panel.hidden=!data;this.syncTouch();
    if(!data) {
      if(document.activeElement instanceof HTMLElement&&this.panel.contains(document.activeElement)) document.activeElement.blur();
      return;
    }
    this.panel.dataset.view=data.view;
    el('kicker').textContent=data.kicker??'';
    if(data.view==='menu') {
      const first=document.createElement('span'), second=document.createElement('em');
      first.textContent='INSERT';second.textContent='CHAOS';this.heading.replaceChildren(first,second);
    } else this.heading.textContent=data.heading;
    this.description.textContent=data.text??'';
    this.guide.hidden=!data.guide;
    if(data.guide) {
      this.guide.replaceChildren(...chapters.map(chapter=>{
        const item=document.createElement('li');
        const title=document.createElement('strong');
        title.textContent=chapter.name;
        item.append(title,document.createTextNode(chapter.help));
        return item;
      }));
      this.guide.scrollTop=0;
    }
    el('record').hidden=!data.record;
    this.illustration.replaceChildren(...(data.icon?[pixelIcon(data.icon)]:[]));
    this.button(this.primary,data.primary,data.view==='menu');
    this.button(this.secondary,data.secondary,false);
  }

  private button(button:HTMLButtonElement,action:Panel['primary'],playIcon:boolean) {
    button.hidden=!action;button.disabled=!action;button.onclick=action?.[1]??null;
    button.textContent=action?.[0]??'';
    if(playIcon&&action) {
      const icon=document.createElement('span');icon.textContent='▶';icon.setAttribute('aria-hidden','true');button.append(icon);
    }
  }
}
