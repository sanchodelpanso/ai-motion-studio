// Browser regressions for actual GPU compositing and Canvas text caching.
// Run: node --import tsx --test experiments/webgl-looks/regressions.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLab } from './harness.ts';

test('WebGL authoring regressions', async t => {
  const lab = await openLab();
  try {
    // String evaluation avoids carrying tsx's function-name helpers into the browser.
    const results = await lab.page.evaluate(`(async () => {
      const { LookRenderer } = await import('/src/look-renderer/LookRenderer.ts');
      const { validateLook, validateScene } = await import('/src/look-renderer/validate.ts');
      const look = {schemaVersion:1,id:'test',palette:{paper:'#FFFFFF',red:'#FF0000',blue:'#0000FF',ink:'#000000'},materials:{red:{model:'solid',color:'red'},blue:{model:'solid',color:'blue'}},shadows:{},textStyles:{title:{fontFamily:'Arial',fontWeight:400,fontSize:40,units:'logical-px',color:'ink',align:'left',baseline:'alphabetic',letterSpacing:0}}};
      const scene = {schemaVersion:1,id:'test',look:'test',frame:{width:400,height:300},duration:1,seed:1,background:{space:'screen',color:'paper'},nodes:[{id:'left',kind:'box',size:[100,200,500],position:[-100,0,0],material:'red',opacity:0.5},{id:'right',kind:'box',size:[100,200,500],position:[100,0,0],material:'blue',opacity:0.5}],graphics:[],tracks:[],camera:{projection:'orthographic',rig:'orbit',target:[0,0,0],distance:1800,yawDeg:0,elevationDeg:0,viewHeight:300,near:1,far:4000}};
      const create = () => { const r=new LookRenderer(document.createElement('canvas'));r.setSize(400,300);return r; };
      const load = async (r,l,s) => {
        const recipe=validateLook(l),checked=validateScene(s,recipe.value);
        if(!recipe.ok||!checked.ok)throw new Error(JSON.stringify([...recipe.findings,...checked.findings]));
        r.load(recipe.value,checked.value);await r.ready();
      };
      const r=create();
      try {
        await load(r,look,scene);
        const pixel=yaw=>{r.render(0,{inspect:{yawDeg:yaw}});const data=r.read(),i=(150*400+200)*4;return Array.from(data.slice(i,i+4));};
        const plus=pixel(15),minus=pixel(-15),seekBack=pixel(15);
        const reordered=structuredClone(scene);reordered.nodes.reverse();
        await load(r,look,reordered);
        const reorderedPlus=pixel(15),reorderedMinus=pixel(-15);

        const textScene={...scene,nodes:[],graphics:[{id:'title',kind:'text',space:'screen',position:[20,60],text:'TEST',style:'title'}]};
        const capture=async(renderer,l)=>{await load(renderer,l,textScene);renderer.render(0);return renderer.read();};
        const initial=await capture(r,look);
        const recolored=structuredClone(look);recolored.palette.ink='#FF0000';
        const colorFrame=await capture(r,recolored);
        const restyled=structuredClone(recolored);restyled.textStyles.title.fontSize=60;restyled.textStyles.title.fontWeight=700;
        const styleFrame=await capture(r,restyled);
        const fresh=create();
        let expectedColor,expectedStyle;
        try {expectedColor=await capture(fresh,recolored);expectedStyle=await capture(fresh,restyled);}finally{fresh.dispose();}
        const diff=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
        return {transparency:{plus,minus,seekBack,reorderedPlus,reorderedMinus},text:{colorChanged:diff(initial,colorFrame),styleChanged:diff(colorFrame,styleFrame),colorVsFresh:diff(colorFrame,expectedColor),styleVsFresh:diff(styleFrame,expectedStyle)}};
      } finally {r.dispose();}
    })()`) as {
      transparency: { plus: number[]; minus: number[]; seekBack: number[]; reorderedPlus: number[]; reorderedMinus: number[] };
      text: { colorChanged: number; styleChanged: number; colorVsFresh: number; styleVsFresh: number };
    };
    await t.test('transparency follows depth through ±15° orbits, independent of declaration order', () => {
      const v = results.transparency;
      assert(v.plus[2] > v.plus[0], 'blue box must be in front at +15°');
      assert(v.minus[0] > v.minus[2], 'red box must be in front at -15°');
      assert.deepEqual(v.plus, v.reorderedPlus);
      assert.deepEqual(v.minus, v.reorderedMinus);
      assert.deepEqual(v.plus, v.seekBack);
    });
    await t.test('reloading a palette or text style matches a fresh renderer', () => {
      assert(results.text.colorChanged > 0);
      assert(results.text.styleChanged > 0);
      assert.equal(results.text.colorVsFresh, 0);
      assert.equal(results.text.styleVsFresh, 0);
    });
    assert.deepEqual(lab.errors, []);
  } finally { await lab.close(); }
});
