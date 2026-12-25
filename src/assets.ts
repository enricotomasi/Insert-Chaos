import type Phaser from 'phaser';
import {mazeArt,type Art} from './art';
import type {StageFactory} from './stage';

const imports = [
  () => import('./stages/maze'),
  () => import('./stages/maze'),
  () => import('./stages/warehouse'),
  () => import('./stages/road'),
  () => import('./stages/crossing'),
  () => import('./stages/pyramid'),
  () => import('./stages/city'),
  () => import('./stages/duel'),
  () => import('./stages/saucers'),
  () => import('./stages/invasion')
];

export interface Chapter {create:StageFactory; art:Art}

export class Assets {
  private cache=new Map<number,Promise<Chapter>>();
  private ready=new Map<number,Chapter>();
  private queue=Promise.resolve();
  constructor(private scene:Phaser.Scene) {}

  loaded(index:number) {return this.ready.get(index);}

  get(index:number) {
    const cached=this.cache.get(index);
    if(cached) return cached;
    const pending=Promise.all([imports[index](),this.art(index)])
      .then(([mod,art])=>{
        const chapter={create:mod.create,art};
        this.ready.set(index,chapter);
        return chapter;
      })
      .catch(error=>{this.cache.delete(index);throw error;});
    this.cache.set(index,pending);
    return pending;
  }

  private art(index:number):Promise<Art> {
    if(index<2) return Promise.resolve(mazeArt);
    const key='chapter-art-'+index;
    const job=this.queue.then(()=>new Promise<Art>((resolve,reject)=>{
      const cache=this.scene.cache.json;
      if(cache.exists(key)){resolve(cache.get(key) as Art);return;}
      this.scene.load.once('complete',()=>{
        if(cache.exists(key)) resolve(cache.get(key) as Art);
        else reject(new Error('Palette mancante per il quadro '+(index+1)));
      });
      this.scene.load.json(key,import.meta.env.BASE_URL+'stages/'+index+'.json');
      this.scene.load.start();
    }));
    this.queue=job.then(()=>{},()=>{});
    return job;
  }
}
