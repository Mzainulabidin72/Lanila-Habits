import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export {gsap,ScrollTrigger};

export const MOTION=Object.freeze({
 fast:.18,
 standard:.32,
 entrance:.42,
 stagger:.045,
 distance:10,
 ease:'power2.out',
});

let lenisInstance=null;
export const setLenisInstance=instance=>{lenisInstance=instance};

export function scrollTo(target,{block='start'}={}){
 if(target==null)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(lenisInstance&&!reduced){const offset=block==='center'&&typeof target!=='number'?-window.innerHeight/2+target.getBoundingClientRect().height/2:0;lenisInstance.scrollTo(target,{duration:MOTION.standard,offset});return}
 if(typeof target==='number'){window.scrollTo({top:target,behavior:reduced?'auto':'smooth'});return}
 target?.scrollIntoView({behavior:reduced?'auto':'smooth',block});
}
