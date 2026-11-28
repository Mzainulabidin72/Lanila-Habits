import {useEffect} from 'react';
import Lenis from 'lenis';
import {gsap,ScrollTrigger,setLenisInstance} from '../lib/motion';

export default function useSmoothScroll(){
 useEffect(()=>{
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference) and (pointer: fine)',()=>{
   const lenis=new Lenis({autoRaf:true,smoothWheel:true,syncTouch:false,anchors:false});
   const update=()=>ScrollTrigger.update();
   lenis.on('scroll',update);
   setLenisInstance(lenis);
   return()=>{lenis.off('scroll',update);lenis.destroy();setLenisInstance(null)};
  });
  return()=>media.revert();
 },[]);
}
