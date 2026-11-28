import {useLayoutEffect,useRef} from 'react';
import {gsap,ScrollTrigger,MOTION} from '../lib/motion';

export default function MotionPage({children}){
 const root=useRef(null);
 useLayoutEffect(()=>{
  if(!root.current)return;
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
   const ctx=gsap.context(()=>{
    const heading=root.current.querySelector('.page-header')||root.current.firstElementChild;
    if(heading)gsap.fromTo(heading,{autoAlpha:0,y:MOTION.distance},{autoAlpha:1,y:0,duration:MOTION.standard,ease:MOTION.ease,clearProps:'opacity,visibility,transform'});
    [...root.current.querySelectorAll('[data-motion-reveal]')].slice(0,10).forEach(element=>{
     const children=element.matches('.stats,.agrid')?[...element.children]:[];
     const targets=children.length?children:[element];
     gsap.fromTo(targets,{autoAlpha:0,y:MOTION.distance},{autoAlpha:1,y:0,duration:MOTION.entrance,ease:MOTION.ease,stagger:children.length?MOTION.stagger:0,clearProps:'opacity,visibility,transform',immediateRender:false,scrollTrigger:{trigger:element,start:'top 90%',once:true}});
    });
    const chartBars=root.current.querySelectorAll('[data-motion-chart] .bar-r');
    if(chartBars.length)gsap.fromTo(chartBars,{scaleY:0,transformOrigin:'center bottom'},{scaleY:1,duration:.48,ease:MOTION.ease,stagger:.025,clearProps:'transform',immediateRender:false,scrollTrigger:{trigger:chartBars[0].ownerSVGElement,start:'top 88%',once:true}});
    const badges=root.current.querySelectorAll('.ach.newly-unlocked .bd');
    badges.forEach(badge=>gsap.fromTo(badge,{scale:.84,autoAlpha:.65},{scale:1,autoAlpha:1,duration:MOTION.entrance,ease:MOTION.ease,delay:.12,clearProps:'transform,opacity,visibility',scrollTrigger:{trigger:badge,start:'top 88%',once:true}}));
   },root);
   return()=>ctx.revert();
  });
  const refresh=requestAnimationFrame(()=>ScrollTrigger.refresh());
  return()=>{cancelAnimationFrame(refresh);media.revert()};
 },[]);
 return <div className="motion-page" ref={root}>{children}</div>;
}
