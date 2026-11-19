import React, {createContext, useContext} from 'react';
export type Format='portrait'|'landscape';
export type Canvas={width:number;height:number};
export const PORTRAIT:Canvas={width:1080,height:1920};
export function canvasFor(format:Format='portrait'):Canvas {
 if(format==='portrait')return PORTRAIT;
 if(format==='landscape')return {width:1920,height:1080};
 throw Error('Unknown format: '+format);
}
export const CanvasContext=createContext<Canvas>(PORTRAIT);
export const useCanvas=()=>useContext(CanvasContext);
