import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { photos } from '@/data/offline';
import { coachingFor } from '@/lib/coach';
import { getExercise } from '@/lib/exercises';
import type { Exercise } from '@/lib/types';
import { Chip, T } from './kit';
import { plural, tr } from '@/lib/i18n';
import { useColors } from './theme';

// Side or front views for movements without source photography.
const poses: Record<string, [string,string,string?]> = {
  Burpees: ['M60 32V65L48 99M60 65L72 99M38 60L60 36L82 60','M87 59L51 62L13 69M85 59L86 98M13 69L10 79'],
  Jumping_Jacks: ['M60 32V65L55 99M60 65L65 99M47 64L60 36L73 64','M60 32V65L32 99M60 65L88 99M33 10L60 36L87 10'],
  Shadow_Boxing: ['M60 32V65L40 99M60 65L80 99M75 26L71 50L60 36L47 50L45 26','M60 32V65L40 99M60 65L80 99M105 30L60 36L47 50L45 26'],
  Fan_Bike: ['M60 32L47 62L74 67L62 92M60 36L90 32','M60 32L47 62L70 54L81 75M60 36L73 27','M38 62H52L90 81H62M90 81L90 32'],
  Aqua_Jogging: ['M60 32V65L86 62L80 88M60 65L44 97M60 36L48 54L29 50','M60 32V65L72 97M60 65L36 62L38 88M60 36L72 54L91 50'],
  Rowing_On_Water: ['M60 32L47 74L72 50L92 78M60 36L89 49','M30 33L47 74L92 78M32 37L24 58L48 54','M6 76L22 87H99L115 76'],
};
const bell = 'M60 32V65L48 99M60 65L72 99M';
const legs = 'M82 54L44 54L9 48M44 54L12 62M';
const halo = bell+'60 36L40 20L47 9L75 18L60 36';
const overhead = bell+'60 36L50 20L58 5L70 20L60 36';
Object.assign(poses, {
  Kettlebell_Halo: [halo,bell+'60 36L80 20L73 9L45 18L60 36','M42 8Q60 -2 78 8'],
  Kettlebell_Halo_With_Overhead_Extension: [halo,overhead],
  Kettlebell_Overhead_Triceps_Extension: [bell+'60 36L43 9L56 29L77 9L60 36',overhead],
  Kickboard_Swimming: [legs+'80 54L111 50','M82 54L44 54L9 65M44 54L12 42M80 54L111 50','M100 48H118'],
  Swimming_Backstroke: [legs+'78 54L73 12M78 54L44 62',legs+'78 54L114 48M78 54L45 61'],
  Swimming_Freestyle: [legs+'78 54L114 48M78 54L51 32L35 48',legs+'78 54L60 81L41 69M78 54L114 48'],
  Swimming_Butterfly: [legs+'78 54L114 48',legs+'78 54L50 20M78 54L50 88'],
  Swimming_Breaststroke: [legs+'78 54L114 54','M82 54L44 54L32 32L13 45M44 54L32 76L13 63M78 54L89 32M78 54L89 76'],
});

export function Photo({id,large=false,frame=0}:{id:string;large?:boolean;frame?:number}) {
  const ex = getExercise(id);
  const src = photos[ex?.images[frame] ?? ''];
  const pose = poses[id];
  const size = large ? {width:'100%' as const,height:238} : {width:48,height:48};
  if(src) return <Image source={src} style={{...size,borderRadius:12,backgroundColor:'#fff'}} contentFit={large?'contain':'cover'} accessibilityLabel={ex?.name} />;
  if(!pose) return null;
  const [x,y] = pose[frame as 0|1].slice(1).split(/[A-Z ]/).map(Number);
  return <View style={{...size,backgroundColor:'#202026',borderRadius:12}}>
    <Svg viewBox="0 0 120 110" width="100%" height="100%">
      {pose[2] && <Path d={pose[2]} stroke="#929298" strokeWidth={3} fill="none"/>}
      <Path d={pose[frame]} stroke="#C8F53C" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <Circle cx={x} cy={y-10} r={8} fill="#fafafa"/>
    </Svg>
  </View>;
}

export function Guide({ex,compact=false}:{ex:Exercise;compact?:boolean}) {
  const [open,setOpen]=useState(!compact);
  const [details,setDetails]=useState(compact);
  const [frame,setFrame]=useState(0);
  const c=useColors();
  const tips=coachingFor(ex);
  return <View style={{gap:12}}>
    {compact && <Chip label={open?'Hide guide':'Form tips & demo'} selected={open} onPress={()=>setOpen(!open)}/>}
    {open && <>
      {!!(ex.images.length || poses[ex.id]) && <>
        <Photo id={ex.id} large frame={frame}/>
        <View style={{flexDirection:'row',gap:8}}>
          {[0,1].map(i=><Chip key={i} label={tr(ex.images.length?'Photo {n}':'Diagram {n}',{n:i+1})} selected={frame===i} onPress={()=>setFrame(i)}/>)}
        </View>
      </>}
      <T v="headline" color={c.tint}>{tips.feel}</T>
      {!compact && <Chip label={details?'Hide form tips':'Show form tips'} selected={details} onPress={()=>setDetails(!details)}/>}
      {details && ([['Setup',tips.setup],['Movement',tips.cues],['Watch for',tips.mistakes],['Tempo',[tips.tempo]]] as const).map(([label,lines])=>
        <View key={label} style={{gap:5}}>
          <T v="caption" weight="700" color={c.text2}>{label.toUpperCase()}</T>
          {lines.map((line,i)=><T v="subhead" key={i}>{line}</T>)}
        </View>)}
    </>}
  </View>;
}
