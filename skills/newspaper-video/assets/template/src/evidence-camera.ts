/** One camera on one source image: source coordinates remain stable throughout. */
export type Crop={x:number;y:number;width:number;height:number};
export function evidenceCamera(imageWidth:number,imageHeight:number,crop:Crop,progress:number,viewport={width:900,startHeight:760,endHeight:600}){
 if(imageWidth<=0||imageHeight<=0||crop.width<=0||crop.height<=0||crop.x<0||crop.y<0||crop.x+crop.width>imageWidth||crop.y+crop.height>imageHeight)throw Error('Evidence crop outside source');
 const t=Math.max(0,Math.min(1,progress));const p=t*t*(3-2*t);
 const start=Math.min(viewport.width/imageWidth,viewport.startHeight/imageHeight),end=Math.min(viewport.width/crop.width,viewport.endHeight/crop.height);
 const scale=start+(end-start)*p;
 const x=(viewport.width-imageWidth*start)/2*(1-p)+((viewport.width-crop.width*end)/2-crop.x*end)*p;
 const y=(viewport.startHeight-imageHeight*start)/2*(1-p)+((viewport.endHeight-crop.height*end)/2-crop.y*end)*p;
 return {x,y,scale,height:viewport.startHeight+(viewport.endHeight-viewport.startHeight)*p,progress:p};
}
