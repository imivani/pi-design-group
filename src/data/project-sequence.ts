import type { ProjectImage } from './project-details';

type Row = ['scene' | 'inset', number] | ['pair' | 'offset', number, number];
type Sequence = { rows: Row[]; companion?: number; close?: number };

// Numbers refer to the order in the full-size viewer. The opening and
// comparison already have a place in the story. Other views stay available
// in a compact group, with their own links, captions and credits.
const sequences: Record<string, Sequence> = {
  darcy: {rows:[['scene',1], ['offset',8,6], ['pair',10,11]], close:4},
  // Smaller archive originals open together at a readable size.
  'pickel-residence': {companion:1, rows:[]},
  'ryan-residence': {companion:2, rows:[['offset',1,3]]},
  redstone: {rows:[['scene',1], ['pair',2,4], ['inset',5], ['offset',8,3]], close:11},
  'seton-crossing': {rows:[['scene',1], ['pair',10,13], ['offset',8,4]], close:3},
  'crestmont-west': {rows:[['scene',2], ['pair',3,7], ['offset',10,11]], close:4},
  'arbour-lake': {rows:[['scene',1], ['pair',2,3]]},
  central: {rows:[['pair',3,4], ['scene',10], ['offset',6,8]]},
  'arrive-at-darcy-ii': {companion:1, rows:[['inset',3], ['pair',2,4]]},
  'drake-towns': {rows:[['scene',2], ['offset',10,3], ['pair',4,5]], close:11},
  evanston: {rows:[['scene',1], ['offset',2,3], ['pair',8,10]], close:12},
  journey: {rows:[['scene',1], ['pair',3,5]], close:8},
  'lawrie-park': {rows:[['scene',5], ['pair',1,2]], close:6},
  'seton-mixed-use': {rows:[['pair',1,2]]},
  skyview: {rows:[['scene',1], ['pair',2,3], ['offset',8,9], ['pair',16,17]], close:18},
  'mahogany-townhomes': {rows:[['inset',4], ['pair',1,2], ['pair',5,6]]},
  'summit-77-apartments': {rows:[['scene',3], ['pair',6,7]], close:8},
  'summit-77-rowhomes': {rows:[['scene',16], ['pair',10,12], ['offset',17,8], ['inset',14]]},
  symon: {rows:[['scene',3], ['pair',8,9], ['offset',7,1]]},
  'thrive-by-partners': {rows:[['pair',1,3], ['pair',4,5]]},
  'wedderburn-22-rowgalows': {rows:[['pair',1,3]],close:4},
  'zen-belmont': {rows:[['pair',1,2]],close:4},
  'zen-mahogany': {rows:[['pair',1,3], ['pair',4,5]]},
  'misc-residential': {rows:[['pair',5,2], ['pair',3,4]],close:6},
  'homestead-townhomes': {rows:[['scene',1]]},
  'keystone-creek': {rows:[['pair',1,2]]},
  'monocle-mahogany': {rows:[['pair',1,2]]},
  'cave-avenue': {rows:[['offset',1,2]]},
};

export function projectSequence(id:string, gallery:ProjectImage[], comparison?:{drawingIndex:number;photoIndex:number}){
  const images=gallery.map((image,index)=>({image,index}));
  const used=new Set<number>([0]);
  if(comparison){
    used.add(comparison.drawingIndex);
    used.add(comparison.photoIndex);
  }
  const take=(index:number)=>{
    const item=images[index];
    if (!item || item.image.medium==='drawing' || used.has(index)) throw new Error('Check the sequence for '+id+' at '+index);
    used.add(index);
    return item;
  };
  const design=sequences[id];
  const companion=design?.companion!==undefined ? take(design.companion) : undefined;
  const panels=(design?.rows||[]).map(([kind,...indices])=>({kind, figures:indices.map(take)}));
  const closing=design?.close!==undefined ? take(design.close) : undefined;
  const drawings=images.filter(({image,index})=>image.medium==='drawing' && !used.has(index));
  const extras=images.filter(({image,index})=>image.medium!=='drawing' && !used.has(index));
  if(!design || extras.length<2){
    for(let i=0; i<extras.length; i+=2) {
      const figures=extras.slice(i,i+2);
      panels.push({kind:figures.length>1?'pair':'inset',figures});
    }
    extras.length=0;
  }
  return { panels, closing, drawings, extras, companion };
}
