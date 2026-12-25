import Phaser from 'phaser';
import './style.css';
import {Assets,type Chapter} from './assets';
import {createSprites,mazeArt,Painter} from './art';
import {AudioEffects} from './audio';
import {chapters,difficulty,HEIGHT,RECOVERY,STEP,WIDTH} from './config';
import {Controls} from './input';
import {Platform} from './platform';
import {advance,addScore,loseLife,newGame} from './state';
import type {Stage,StageContext} from './stage';
import {Interface,read,save} from './ui';

type Mode='boot'|'menu'|'loading'|'playing'|'pause'|'over';

class Arcade extends Phaser.Scene {
  private ui!:Interface;
  private controls!:Controls;
  private assets!:Assets;
  private painter!:Painter;
  private platform=new Platform();
  private effects=new AudioEffects();
  private state=newGame(Math.max(0,Number(read('record'))||0));
  private mode:Mode='boot';
  private stage?:Stage;
  private tipTime=0;
  private noticeTime=0;
  private practiceArmed=false;
  private accumulator=0;
  private clock=0;
  private protection=0;
  private foreground=true;
  private pendingAdvance=false;
  private preloadAfter=0;
  private nextAsset=2;

  create() {
    this.painter=new Painter(this);
    createSprites(this);
    this.assets=new Assets(this);
    this.controls=new Controls(()=>this.pause(),()=>this.effects.unlock(),()=>this.mode==='playing',()=>this.enablePractice());
    this.ui=new Interface(()=>this.pause(),value=>{this.effects.enabled=value;if(value)this.effects.unlock();},()=>this.controls.clear());
    this.platform.setLoading(true);
    void this.platform.init();
    const unfocus=()=>{
      this.foreground=false;this.controls.clear();
      if(this.mode==='playing') this.pause();
    };
    addEventListener('blur',unfocus);
    addEventListener('focus',()=>{this.foreground=true;});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden) unfocus();else this.foreground=document.hasFocus();
    });
    this.boot();
  }

  private boot() {
    this.platform.setLoading(true);
    void this.assets.get(0).then(()=>{
      this.platform.setLoading(false);this.menu();
    },()=>{
      this.platform.setLoading(false);
      this.ui.show({view:'loading',heading:'CARICAMENTO',text:'Impossibile caricare il labirinto.',primary:['RIPROVA',()=>this.boot()]});
    });
  }

  private menu() {
    this.mode='menu';
    this.ui.update(this.state,false);
    this.ui.show({view:'menu',heading:'INSERT CHAOS',kicker:'ARCADE / 01',text:'Recupera i CRT. Sopravvivi al caos.',record:true,
      primary:['PLAY',()=>this.start()],secondary:['HOW TO PLAY',()=>this.help(false)]});
  }

  private help(paused:boolean) {
    const chapter=chapters[this.state.stage];
    this.ui.show({view:'help',heading:paused?chapter.name:'HOW TO PLAY',kicker:paused?'HELP / '+chapter.tag:'GUIDA AL CABINATO',
      icon:paused?chapter.icon:undefined,guide:!paused,
      text:paused?chapter.help:'Recupera i CRT in dieci quadri consecutivi. Vite e punti si conservano, anche quando il labirinto ricomincia a difficoltà maggiore.\nPC • Frecce o WASD, Spazio per agire, P o Esc per la pausa.\nMobile • Trascina il joystick e usa A anche con un altro dito. Nell’Attraversamento, torna al centro per saltare ancora nello stesso verso.',
      primary:['INDIETRO',()=>paused?this.pauseMenu():this.menu()]});
  }

  private start() {
    this.effects.unlock();
    this.state=newGame(this.state.record,this.practiceArmed);
    this.practiceArmed=false;
    this.stage=undefined;this.nextAsset=2;this.accumulator=0;
    this.controls.clear();
    this.loadStage();
    if(this.state.infiniteLives) this.notice('Vite infinite attive',3);
  }

  private enablePractice() {
    if(this.mode==='boot'||this.mode==='menu'||this.mode==='over') {
      this.practiceArmed=true;
      this.notice('Vite infinite per la prossima partita',3);
    } else {
      this.state.infiniteLives=true;
      this.stats();
      this.notice('Vite infinite attive',3);
    }
  }

  private notice(text:string,duration=RECOVERY) {
    this.noticeTime=text?duration:0;
    this.ui.notice(text);
  }

  private context(art:StageContext['art']):StageContext {
    const arcade=this;
    return {
      input:this.controls,art,tuning:difficulty(this.state.cycle),
      get invulnerable(){return arcade.protection>0;},
      get opacity(){return arcade.protection>0&&Math.floor(arcade.clock*15)%2===0?.34:1;},
      points:(value,effect='score')=>{addScore(this.state,value);this.effects.play(effect);this.stats();},
      sound:effect=>this.effects.play(effect),
      hurt:(reason,recover)=>this.hit(reason,recover),
      finish:()=>{this.pendingAdvance=true;}
    };
  }

  private stats() {
    save('record',String(this.state.record));
    this.ui.update(this.state,true);
  }

  private hit(reason:string,recover:()=>void) {
    if(this.protection>0||this.pendingAdvance||this.mode!=='playing')return false;
    this.effects.play('hit');
    this.protection=RECOVERY;
    if(loseLife(this.state)) {
      this.mode='over';this.platform.setPlaying(false);this.controls.clear();this.stats();
      this.notice('');this.ui.tip('');
      this.ui.show({view:'over',heading:'GAME OVER',kicker:'CICLO '+this.state.cycle+' / '+chapters[this.state.stage].name,
        text:reason+'. Punteggio '+this.state.score+'.',record:true,
        primary:['RIGIOCA',()=>this.start()],secondary:['MENU',()=>{this.stage=undefined;this.menu();}]});
    } else {
      this.stats();this.notice(reason);recover();
    }
    return true;
  }

  private loadStage() {
    const index=this.state.stage;
    this.notice('');
    const ready=this.assets.loaded(index);
    if(ready) {
      this.openStage(ready);
      return;
    }
    this.mode='loading';
    this.platform.setPlaying(false);this.platform.setLoading(true);
    this.tipTime=0;this.ui.tip('Caricamento…');
    void this.assets.get(index).then(chapter=>{
      this.platform.setLoading(false);
      this.openStage(chapter);
    },()=>{
      this.platform.setLoading(false);
      this.ui.tip('');
      this.ui.show({view:'loading',heading:chapters[index].name,text:'Caricamento interrotto.',primary:['RIPROVA',()=>this.loadStage()]});
    });
  }

  private openStage(chapter:Chapter) {
    this.controls.allowDiagonals(this.state.stage===8);
    this.stage=chapter.create(this.context(chapter.art));
    this.protection=0;
    this.preloadAfter=.7;
    this.stats();
    this.showTip();
    if(this.foreground&&!document.hidden) {
      this.mode='playing';
      this.ui.show();
      this.platform.setPlaying(true);
    } else this.pauseMenu();
  }

  private showTip() {
    const chapter=chapters[this.state.stage];
    this.tipTime=this.state.cycle===1?4.5:2;
    this.ui.tip(this.state.cycle===1?chapter.name+' · '+chapter.tip:chapter.name);
  }

  private advanceStage() {
    const previous=this.state.stage;
    this.pendingAdvance=false;
    advance(this.state);
    this.effects.play('transition');
    if(previous===0&&this.stage?.continueWith) {
      this.stage=this.stage.continueWith(this.context(mazeArt));
      this.stats();
      this.showTip();
    } else this.loadStage();
  }

  private resume() {
    this.controls.clear();
    this.accumulator=0;
    this.mode='playing';
    this.ui.show();
    this.platform.setPlaying(true);
  }

  private pauseMenu() {
    this.mode='pause';this.platform.setPlaying(false);this.controls.clear();
    this.ui.show({view:'paused',heading:'PAUSA',kicker:chapters[this.state.stage].tag,
      primary:['RIPRENDI',()=>{this.effects.unlock();this.foreground=!document.hidden;this.resume();}],secondary:['HELP',()=>this.help(true)]});
  }

  private pause() {
    if(this.mode==='playing') this.pauseMenu();
    else if(this.mode==='pause'&&!document.hidden) {this.foreground=true;this.resume();}
  }

  private prefetch() {
    const index=this.nextAsset;
    if(index>=chapters.length)return;
    this.nextAsset++;
    void this.assets.get(index).catch(()=>{});
  }

  private play(dt:number) {
    this.accumulator+=dt;
    while(this.accumulator>=STEP&&this.mode==='playing') {
      this.accumulator-=STEP;
      if(this.protection>0) {
        this.protection=Math.max(0,this.protection-STEP);
      }
      if(this.tipTime>0) {
        this.tipTime=Math.max(0,this.tipTime-STEP);
        if(this.tipTime===0)this.ui.tip('');
      }
      this.stage?.step(STEP);
      this.controls.endStep();
      if(this.pendingAdvance) this.advanceStage();
    }
    this.preloadAfter-=dt;
    if(this.mode==='playing'&&this.preloadAfter<=0) {this.preloadAfter=2.3;this.prefetch();}
  }

  update(_time:number,delta:number) {
    if(!this.painter)return;
    const dt=Math.min(.05,delta/1000);
    this.clock+=dt;
    if(this.mode==='playing')this.play(dt);
    if(this.noticeTime>0) {
      this.noticeTime=Math.max(0,this.noticeTime-dt);
      if(this.noticeTime===0)this.ui.notice('');
    }
    this.painter.begin();
    if(this.stage)this.stage.draw(this.painter);
    else this.drawTitle();
    this.painter.end();
  }

  private drawTitle() {
    const p=this.painter,a=mazeArt,t=this.clock;
    p.rect(0,0,320,240,a.sky);p.stars(t,a,14,187);p.skyline(a,216,54);
    for(let i=0;i<9;i++) {
      p.line(140+i*18,178,86+i*29,240,a.line);
      p.rect(149,181+i*i*.77,171,1,a.line,.78);
    }
    const y=95+Math.sin(t*2)*3;
    p.dot(250,102,51,'#46264f',.75);p.dot(250,102,41,'#67365f',.35);
    for(let i=0;i<6;i++)p.line(218+i*4,130+i*4,284-i*4,130+i*4,a.accent);
    p.sprite('crt',251,y,5);
    p.sprite('hero',234,154+Math.sin(t*3)*2,3);
    p.sprite('crt',271,168,2);p.sprite('crt',294,179,1.5);
    p.sprite('drone',290,51+Math.sin(t*3)*3,1.6);
  }
}

new Phaser.Game({
  type:Phaser.CANVAS, width:WIDTH,height:HEIGHT,parent:'game',backgroundColor:mazeArt.sky,
  pixelArt:true,antialias:false,roundPixels:true,audio:{noAudio:true},banner:false,scene:[Arcade],
  input:{keyboard:false,mouse:false,touch:false,gamepad:false}
});
