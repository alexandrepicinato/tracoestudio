/** Traço Studio — motor raster independente da interface. */
export const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function normalizedRect(a,b){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};}
export function floodFill(ctx,x,y,color,tolerance=24,bounds=null){
 const {width:w,height:h}=ctx.canvas;x=Math.floor(x);y=Math.floor(y);
 const left=bounds?clamp(Math.ceil(bounds.x),0,w):0,right=bounds?clamp(Math.ceil(bounds.x+bounds.w),0,w):w;
 const top=bounds?clamp(Math.ceil(bounds.y),0,h):0,bottom=bounds?clamp(Math.ceil(bounds.y+bounds.h),0,h):h;
 if(x<left||y<top||x>=right||y>=bottom)return false;
 const img=ctx.getImageData(0,0,w,h),d=img.data,seed=(y*w+x)*4,target=Array.from(d.slice(seed,seed+4));
 if(target.every((v,k)=>v===color[k]))return false;
 const seen=new Uint8Array(w*h),stack=[y*w+x];let count=0;
 const matches=p=>!seen[p]&&Math.max(Math.abs(d[p*4]-target[0]),Math.abs(d[p*4+1]-target[1]),Math.abs(d[p*4+2]-target[2]),Math.abs(d[p*4+3]-target[3]))<=tolerance;
 while(stack.length){const p=stack.pop();if(!matches(p))continue;const py=Math.floor(p/w);let px=p%w;
 while(px>left&&matches(py*w+px-1))px--;let spanAbove=false,spanBelow=false;
 for(;px<right&&matches(py*w+px);px++){const q=py*w+px;seen[q]=1;d.set(color,q*4);count++;
 if(py>top){const ok=matches(q-w);if(ok&&!spanAbove)stack.push(q-w);spanAbove=ok;}
 if(py<bottom-1){const ok=matches(q+w);if(ok&&!spanBelow)stack.push(q+w);spanBelow=ok;}}
 }
 ctx.putImageData(img,0,0);return count>0;
}
export function adjustPixels(ctx,{brightness=0,contrast=0,invert=false,grayscale=false}={}){
 const img=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height),d=img.data;const c=clamp(contrast,-100,100)*2.55,f=(259*(c+255))/(255*(259-c));
 for(let i=0;i<d.length;i+=4){if(grayscale){const g=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];d[i]=d[i+1]=d[i+2]=g;}for(let k=0;k<3;k++){let v=f*(d[i+k]-128)+128+brightness*2.55;d[i+k]=invert?255-v:v;}}
 ctx.putImageData(img,0,0);
}
export class DrawingEngine{
 constructor(makeCanvas,loadImage){this.makeCanvas=makeCanvas;this.loadImage=loadImage;this.width=1600;this.height=1000;this.title='Sem título';this.layers=[];this.history=[];this.cursor=-1;this.selected=null;this.historyLimit=16;}
 canvas(w=this.width,h=this.height){return this.makeCanvas(w,h);}
 newDocument(w,h,title='Sem título',transparent=false){this.width=w;this.height=h;this.title=title;this.layers=[];this.history=[];this.cursor=-1;const base=this.addLayer(transparent?'Camada 1':'Papel');if(!transparent){base.canvas.getContext('2d').fillStyle='#ffffff';base.canvas.getContext('2d').fillRect(0,0,w,h);base.locked=true;this.addLayer('Desenho');}this.selected=this.layers.at(-1).id;this.checkpoint('Novo documento');}
 addLayer(name='Camada '+(this.layers.length+1)){const layer={id:globalThis.crypto?.randomUUID?.()??'l'+Date.now()+Math.random(),name,visible:true,locked:false,opacity:1,blend:'source-over',x:0,y:0,scale:1,rotation:0,flipX:false,canvas:this.canvas()};this.layers.push(layer);this.selected=layer.id;return layer;}
 get active(){return this.layers.find(l=>l.id===this.selected);}
 drawLayer(ctx,l,overrides={}){if(!l.visible)return;const p={...l,...overrides};ctx.save();ctx.globalAlpha=p.opacity;ctx.globalCompositeOperation=p.blend;ctx.translate(p.x+this.width/2,p.y+this.height/2);ctx.rotate(p.rotation*Math.PI/180);ctx.scale(p.flipX?-p.scale:p.scale,p.scale);ctx.drawImage(p.canvas,-this.width/2,-this.height/2);ctx.restore();}
 composite(target=this.canvas(),extra=null){const ctx=target.getContext('2d');ctx.clearRect(0,0,target.width,target.height);for(const l of this.layers){this.drawLayer(ctx,l,extra?.id===l.id?{canvas:extra.canvas}:{});}return target;}
 bake(layer=this.active){const c=this.canvas();this.drawLayer(c.getContext('2d'),layer,{opacity:1,blend:'source-over',visible:true});layer.canvas=c;layer.x=layer.y=layer.rotation=0;layer.scale=1;layer.flipX=false;}
 serialize(){return {format:'traco-studio',version:1,width:this.width,height:this.height,title:this.title,selected:this.selected,layers:this.layers.map(({canvas,...props})=>({...props,image:canvas.toDataURL('image/png')}))};}
 checkpoint(label){const snap={label,data:this.serialize()};this.history=this.history.slice(0,this.cursor+1);this.history.push(snap);while(this.history.length>this.historyLimit||this.history.length>1&&this.history.reduce((s,h)=>s+h.data.layers.reduce((a,l)=>a+l.image.length,0),0)>40_000_000)this.history.shift();this.cursor=this.history.length-1;}
 validate(data){if(data?.format!=='traco-studio'||data.version!==1||!Number.isInteger(data.width)||!Number.isInteger(data.height)||data.width<1||data.height<1||data.width>4096||data.height>4096||data.width*data.height>16_000_000||!Array.isArray(data.layers)||!data.layers.length||data.layers.length>24||data.width*data.height*data.layers.length>64_000_000)throw Error('Projeto inválido ou acima do limite (4096 px, 16 MP, 24 camadas, 64 MP somados).');const ids=new Set();for(const l of data.layers){if(typeof l.id!=='string'||ids.has(l.id)||typeof l.image!=='string'||!l.image.startsWith('data:image/png;base64,')||l.image.length>90_000_000)throw Error('Camada inválida.');ids.add(l.id);for(const [k,lo,hi] of [['opacity',0,1],['x',-32768,32768],['y',-32768,32768],['scale',.05,10],['rotation',-360,360]])if(typeof l[k]!=='number'||!Number.isFinite(l[k])||l[k]<lo||l[k]>hi)throw Error('Propriedade inválida: '+k);}return true;}
 async restore(data){this.validate(data);const width=data.width,height=data.height;const allowed=['source-over','multiply','screen','overlay','darken','lighten'];const layers=[];
 for(const l of data.layers){const img=await this.loadImage(l.image);if(img.width!==width||img.height!==height)throw Error('Dimensões da camada incompatíveis.');const canvas=this.makeCanvas(width,height);canvas.getContext('2d').drawImage(img,0,0);layers.push({id:l.id,name:String(l.name??'Camada').slice(0,100),visible:l.visible!==false,locked:!!l.locked,opacity:l.opacity,blend:allowed.includes(l.blend)?l.blend:'source-over',x:l.x,y:l.y,scale:l.scale,rotation:l.rotation,flipX:!!l.flipX,canvas});}
 this.width=width;this.height=height;this.title=String(data.title??'Sem título').slice(0,100);this.layers=layers;this.selected=layers.some(l=>l.id===data.selected)?data.selected:layers.at(-1).id;
 }
 async undo(){if(this.cursor<=0)return false;await this.restore(this.history[this.cursor-1].data);this.cursor--;return true;}
 async redo(){if(this.cursor>=this.history.length-1)return false;await this.restore(this.history[this.cursor+1].data);this.cursor++;return true;}
 async open(data){await this.restore(data);this.history=[];this.cursor=-1;this.checkpoint('Projeto aberto');}
 duplicate(){const a=this.active,b=this.addLayer(a.name+' cópia');Object.assign(b,{...a,id:b.id,name:b.name,canvas:b.canvas});b.canvas.getContext('2d').drawImage(a.canvas,0,0);return b;}
 mergeDown(){const i=this.layers.findIndex(l=>l.id===this.selected);if(i<1||this.active.locked||this.layers[i-1].locked)return false;const below=this.layers[i-1],top=this.active,c=this.canvas();this.drawLayer(c.getContext('2d'),below);this.drawLayer(c.getContext('2d'),top);Object.assign(below,{canvas:c,x:0,y:0,rotation:0,scale:1,flipX:false,opacity:1,blend:'source-over',visible:true});this.layers.splice(i,1);this.selected=below.id;return true;}
 crop(rect){const x=clamp(Math.floor(rect.x),0,this.width-1),y=clamp(Math.floor(rect.y),0,this.height-1),w=Math.max(1,Math.min(Math.floor(rect.w),this.width-x)),h=Math.max(1,Math.min(Math.floor(rect.h),this.height-y));for(const l of this.layers){this.bake(l);const c=this.makeCanvas(w,h);c.getContext('2d').drawImage(l.canvas,x,y,w,h,0,0,w,h);l.canvas=c;}this.width=w;this.height=h;}
}
