import type {Painter} from '../art';
import {overlap,type Point} from '../math.ts';
import type {StageContext} from '../stage';

export class MonitorTrail {
  private steps:Point[]=[];
  private time=0;
  active=false;

  enable() {
    this.active=true;
    this.time=0;
  }

  update(dt:number) {
    if(this.active) this.time+=dt;
  }

  record(tile:Point,maxLinks:number) {
    if(!this.active) return;
    this.steps.unshift(tile);
    this.steps.length=Math.min(this.steps.length,maxLinks+1);
  }

  clear() {this.steps=[];}

  dangerous(context:StageContext) {
    return this.active&&this.time>=context.tuning.maze.trailGrace;
  }

  private end(collected:number,context:StageContext) {
    if(!this.active||collected===0) return 1;
    const {crtPerLink,maxLinks}=context.tuning.maze;
    const links=Math.min(maxLinks,1+Math.floor((collected-1)/crtPerLink));
    return Math.min(this.steps.length,1+links);
  }

  private dangerStart(end:number,context:StageContext) {
    if(!this.dangerous(context)) return end;
    const {trailGrace,activationStep}=context.tuning.maze;
    const activeLinks=1+Math.floor((this.time-trailGrace)/activationStep);
    return Math.max(4,end-activeLinks);
  }

  touches(position:Point,collected:number,context:StageContext) {
    const end=this.end(collected,context);
    return this.steps.slice(this.dangerStart(end,context),end).some(point=>overlap(point,position,.41));
  }

  draw(painter:Painter,collected:number,context:StageContext,screenPosition:(p:Point)=>Point) {
    const end=this.end(collected,context);
    const dangerStart=this.dangerStart(end,context);
    for(let i=1;i<end;i++) {
      const {x,y}=screenPosition(this.steps[i]);
      const danger=i>=dangerStart;
      if(danger) painter.dot(x,y,6,context.art.accent,.35);
      painter.sprite('crt',x,y,.67,false,danger?1:.52);
    }
  }
}
