import type {Art,Painter} from './art';
import type {Effect} from './audio';
import type {difficulty} from './config';
import type {Controls} from './input';

export interface StageContext {
  readonly input:Controls;
  readonly art:Art;
  readonly tuning:ReturnType<typeof difficulty>;
  readonly invulnerable:boolean;
  readonly opacity:number;
  points(value:number,effect?:Effect):void;
  sound(effect:Effect):void;
  hurt(reason:string, recover:()=>void):boolean;
  finish():void;
}

export interface Stage {
  step(dt:number):void;
  draw(painter:Painter):void;
  continueWith?(context:StageContext):Stage;
}
export type StageFactory = (context:StageContext)=>Stage;
