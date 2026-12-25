import type Phaser from 'phaser';

export interface Art { sky:string; dark:string; line:string; accent:string; glow:string }
export const mazeArt:Art = {sky:'#080b25',dark:'#17164a',line:'#5052fa',accent:'#ff53a6',glow:'#53ffd0'};
const ink:Record<string,string> = {
  k:'#10132b', w:'#fff4db', m:'#53ffd0', t:'#168d91', p:'#ff4ca4', r:'#a92875', y:'#ffd046',
  v:'#a176ff', b:'#473c97', s:'#e29a82', g:'#405475'
};

export const pixels = {
  hero:['...yyyy.....','..yyyyyy....','..ppppppp...','..swswsk....','..sssssk....','...sksk.....','..mmtmmt....','.mmmmmmt....','.smmmmmts...','..bbvbb.....','..vv.vv.....','.www.www....'],
  crt:[
    '.gggggggggg..','gwwwwwwwwwwg.','gwtttttttwyg.','gwtmmttttwyg.',
    'gwtmtttttwyg.','gwtttttttwyg.','gwwwwwwwwwwg.','gyyyyyyyywmg.',
    '.gggggggggg..','....gyyg.....','...ggwwgg....'
  ],
  drone:['...rrrr....','..rppppr...','.rpppyppr..','rrpkkkpprr.','rppwmwpppr.','.rppppppr..','..ryyyr....','..y...y....'],
  crate:['bbbbbbbbbb','byyyyyyyvb','byryyyryvb','byyryryyvb','byyyryyyvb','byyryryyvb','byryyyryvb','bvvvvvvvvb','bbbbbbbbbb'],
  car:['...ppr....','..ppprr...','..mtttr...','.rttttbr..','kpppppprk.','kppyypprk.','.ppppppr..','kprrrrprk.','kpwwwwprk.','..r..r....'],
  van:['..wwwwwwww..','.wttttttttw.','wwttttttttww','yyyyyyyyyyyy','kyyyyyyyyyyk','kyrrrrrrrryk','.kkkkkkkkkk.'],
  chip:['..w.w.w..','.mmmmmmm.','wmtttttmw','.mtmmtmm.','wmtmmtmmw','.mtttttm.','wmmmmmmmw','..w.w.w..'],
  rock:['..gg..','.gwwg.','gwvggg','gggvgg','.gggg.','..gg..'],
  bolt:['...p...','..pyp..','.pywyp.','pywwwyp','.pywyp.','..pyp..','...p...'],
  ufo:['....mmmm....','...mttttm...','..mttwtttm..','.vvvvvvvvvv.','vppppppppppv','vwywywywywyv','.rrrrrrrrrr.','...y....y...'],
  alien:['..m.....m..','...m...m...','..mmmmmmm..','.mmwmmmwmm.','mmmmmmmmmmm','m.mmmmmmm.m','m.m.....m.m','...mm.mm...']
} as const;

export type Sprite = keyof typeof pixels;

export function createSprites(scene:Phaser.Scene) {
  for (const [name,rows] of Object.entries(pixels)) {
    const texture = scene.textures.createCanvas(name, rows[0].length, rows.length)!;
    rows.forEach((row,y)=>Array.from(row).forEach((value,x)=>{
      if (!ink[value]) return;
      texture.context.fillStyle = ink[value];
      texture.context.fillRect(x,y,1,1);
    }));
    texture.refresh();
  }
}

export function pixelIcon(name: string) {
  const aliases:Record<string,Sprite> = {tile:'chip', raft:'crate', tail:'crt'};
  const rows = pixels[aliases[name] ?? name as Sprite] ?? pixels.crt;
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const context = canvas.getContext('2d')!;
  rows.forEach((row,y)=>Array.from(row).forEach((value,x)=>{
    if (!ink[value]) return;
    context.fillStyle = ink[value];
    context.fillRect(x,y,1,1);
  }));
  return canvas;
}

const color = (value:string) => parseInt(value.slice(1),16);

export class Painter {
  private graphics:Phaser.GameObjects.Graphics;
  private sprites:Phaser.GameObjects.Image[]=[];
  private labels:Phaser.GameObjects.Text[]=[];
  private spriteIndex=0;
  private labelIndex=0;
  private readonly viewport:Phaser.Scene;
  constructor(viewport:Phaser.Scene) {
    this.viewport=viewport;
    this.graphics=viewport.add.graphics();
  }

  begin() {this.graphics.clear(); this.spriteIndex=0; this.labelIndex=0;}
  end() {
    for(let i=this.spriteIndex;i<this.sprites.length;i++) this.sprites[i].setVisible(false);
    for(let i=this.labelIndex;i<this.labels.length;i++) this.labels[i].setVisible(false);
  }

  rect(x:number,y:number,w:number,h:number,c:string,alpha=1) {
    this.graphics.fillStyle(color(c),alpha).fillRect(Math.round(x),Math.round(y),w,h);
  }
  outline(x:number,y:number,w:number,h:number,c:string) {
    this.graphics.lineStyle(1,color(c)).strokeRect(Math.round(x)+.5,Math.round(y)+.5,w,h);
  }
  line(x:number,y:number,x2:number,y2:number,c:string,width=1) {
    this.graphics.lineStyle(width,color(c)).lineBetween(x,y,x2,y2);
  }
  dot(x:number,y:number,r:number,c:string,alpha=1) {
    this.graphics.fillStyle(color(c),alpha).fillCircle(Math.round(x),Math.round(y),r);
  }
  diamond(x:number,y:number,w:number,h:number,c:string) {
    this.graphics.fillStyle(color(c)).fillPoints([{x,y:y-h},{x:x+w,y},{x,y:y+h},{x:x-w,y}],true);
  }
  sprite(key:Sprite,x:number,y:number,scale=1,flip=false,alpha=1) {
    const i=this.spriteIndex++;
    const image=this.sprites[i] ?? (this.sprites[i]=this.viewport.add.image(0,0,key).setDepth(1));
    if (image.texture.key!==key) image.setTexture(key);
    image.setPosition(Math.round(x),Math.round(y)).setScale(scale).setFlipX(flip).setAlpha(alpha).setVisible(true);
  }
  text(value:string,x:number,y:number,c='#f7edda',size=8,center=false) {
    const i=this.labelIndex++;
    const label=this.labels[i] ?? (this.labels[i]=this.viewport.add.text(0,0,'',{fontFamily:'monospace'}).setDepth(2));
    label.setText(value).setFontSize(size).setColor(c).setPosition(Math.round(x),Math.round(y)).setOrigin(center?.5:0,0).setVisible(true);
  }
  stars(t:number,art:Art,y=27,height=180) {
    for(let i=0;i<53;i++) {
      const x=(i*127+13)%319;
      const sy=y+(i*67+11)%height;
      this.rect(x,sy,i%9===0?2:1,1,i%7===0?art.glow:art.line,.42+.23*Math.sin(t*2+i));
    }
  }
  skyline(art:Art,base=214,offset=0) {
    for(let i=0;i<14;i++) {
      const x=i*25-11, h=20+(i*31+offset)%75;
      this.rect(x,base-h,20,h,art.dark);
      this.rect(x,base-h,20,1,art.line,.65);
      for(let y=base-h+8;y<base-4;y+=10) for(let j=0;j<3;j++)
        if ((i+j+y)%4!==0) this.rect(x+3+j*5,y,2,3,(i+j+y)%8===0?art.accent:art.line,.65);
    }
  }
}

export function hero(p:Painter,x:number,y:number,t:number,moving:boolean,flip=false,alpha=1) {
  p.sprite('hero',x,y-(moving ? Math.floor(t*13)%2 : 0),1,flip,alpha);
}
