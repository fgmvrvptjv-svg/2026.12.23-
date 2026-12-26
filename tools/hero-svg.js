// 用同一套站姿绘制首页和方形头像。构建产物随仓库分发，离线无需构建。
import { writeFileSync } from 'node:fs';
import { idle } from '../public/hero.js';

const parts=[];
idle((d,fill,width=6)=>parts.push('  <path d="'+d+'" fill="'+(fill||'none')+'" stroke-width="'+width+'"/>'));
const actor='<g stroke="#090608" stroke-linejoin="round" stroke-linecap="round">\n'+parts.join('\n')+'\n</g>';
const svg=(box,scene)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'">\n'+scene+'\n</svg>\n';
const save=(name,body)=>writeFileSync(new URL('../public/'+name,import.meta.url),body);
save('hero.svg',svg('0 0 920 930',`<defs>
 <pattern id="dot" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3.5" fill="#ffab27"/></pattern>
 <path id="burst" d="M40 565 190 449 108 260 305 306 318 116 451 244 616 119 611 300 819 257 699 433 887 526 685 578 754 728 564 667 409 820 324 671 123 730 191 589Z"/>
 <path id="flash" d="M0-34 9-9 34 0 9 9 0 34-9 9-34 0-9-9Z" fill="#fff" stroke="#182745" stroke-width="6"/>
</defs>
<g stroke-linejoin="round">
 <use href="#burst" fill="#ffde3a" stroke="white" stroke-width="28"/>
 <use href="#burst" fill="url(#dot)" stroke="#192040" stroke-width="7"/>
 <use href="#flash" x="148" y="170"/><use href="#flash" x="790" y="655"/>
 <path d="M708 209l36-53m-2 81 65-26M138 630l-54 39m37-76-76 16" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
</g>
<ellipse cx="459" cy="862" rx="210" ry="23" fill="#203c6a" opacity=".24"/>
<g transform="translate(890 0) scale(-1 1)">${actor}</g>`));
save('icon.svg',svg('326 18 288 288','<rect x="326" y="18" width="288" height="288" rx="63" fill="#ffde39"/>\n<g transform="translate(934 0) scale(-1 1)">'+actor+'</g>'));
