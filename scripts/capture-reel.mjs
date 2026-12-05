import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({args:['--enable-webgl','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}});
 await page.goto(process.env.DEMO_URL||'http://127.0.0.1:3188/');
 await page.locator('video').evaluate(v=>v.readyState>=2||new Promise(resolve=>v.addEventListener('loadeddata',resolve,{once:true})));
 await page.getByRole('button',{name:'Extract 5-second take'}).click();
 await page.getByText(/frames tracked.*ready to replay/).waitFor({timeout:180000});
 await mkdir('test-results/frames',{recursive:true});
 for(let i=0;i<75;i++){
   await page.getByLabel('Animation timeline').fill(String((i/15).toFixed(2)));
   await page.locator('video').evaluate(v=>!v.seeking||new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true})));
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.screenshot({path:'test-results/frames/'+String(i).padStart(3,'0')+'.png',clip:{x:50,y:400,width:1077,height:360}});
 }
 console.log('Captured 75 actual synchronized source and avatar frames.');
}finally{await browser.close();}
