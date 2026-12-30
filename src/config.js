'use strict';
/* CONFIG: settings, remembered in this browser only. */
const store={get(k,d){try{return JSON.parse(localStorage.getItem('address.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('address.'+k,JSON.stringify(v))}catch{}}};
const CFG={vol:.8,sens:1,bright:1.2,fx:.8,caps:true,edge:true,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,...store.get('cfg',{})};
let paused=false;
