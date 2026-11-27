// Іконка гри: дані HD-слизака, стіни й фону печери → JSON для scripts/icon/render.py.
// Запуск: node scripts/icon/dump.mjs /tmp/icon > /tmp/icon/data.json && python3 scripts/icon/render.py android/app/src/main/res /tmp/icon
const root=new URL('../../src/art/', import.meta.url).href;
const slime=(await import(root+'sprites_hd/slime.js')).default;
const wall=(await import(root+'sprites_hd/wall.js')).default;
const bg=(await import(root+'backgrounds_hd/slimeCave.js')).default;
const out={slime:{palette:slime.palette,frames:slime.frames,cell:slime.cell},wall:{palette:wall.palette,frames:wall.frames,cell:wall.cell,w:wall.w,h:wall.h},bgKeys:Object.keys(bg), bgType: typeof bg};
console.log(JSON.stringify(out));
const ops=[]; const g={fillStyle:(c,a=1)=>ops.push(['s',c,a]),fillRect:(x,y,w,h)=>ops.push(['r',x,y,w,h]),fillCircle:(x,y,r)=>ops.push(['c',x,y,r])};
bg.draw(g,bg.tileW,bg.tileH);
(await import('fs')).writeFileSync(process.argv[2]+'/bg.json',JSON.stringify({w:bg.tileW,h:bg.tileH,ops}));
