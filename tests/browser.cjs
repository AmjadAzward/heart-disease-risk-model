const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=process.env.URL || 'http://127.0.0.1:8146';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({hasTouch:true});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message); console.log(e.message)});
  const go=async name=>{
    await page.goto(url+'/'+name+'.html',{waitUntil:'load'});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width,name);
    const mobile=page.viewportSize().width<=1050;
    assert.equal(await page.isVisible('#menu'),mobile);
    assert.equal(await page.isVisible('#navigation'),!mobile);
    if(mobile){
      await page.tap('#menu');
      assert.equal(await page.locator('#navigation a:visible').count(),7);
      assert.equal(await page.getAttribute('#navigation [aria-current]','href'),name+'.html');
      await page.keyboard.press('Escape');
      assert.equal(await page.isVisible('#navigation'),false);
    }
  };
  for (const width of [1280,768,375,320]){
   await page.setViewportSize({width,height:900});
   await go('index');
   if(width===1280&&process.env.CAPTURE)await page.screenshot({path:'assets/home.png',fullPage:true});
   await page.click('#theme');
   if(width<=1050){
    await page.tap('#menu');
    await page.tap('#theme');
    assert.equal(await page.isVisible('#navigation'),false);
    await page.tap('#menu');
    await page.tap('#navigation a[href="heart.html"]');
    await page.waitForURL('**/heart.html');
   }else await page.click('#theme');
   for(const mode of ['heart','diabetes','advanced']){
    await go(mode==='advanced'?'heart':mode);
    if(mode==='advanced')await page.click('#advanced');
    if(width===1280 && mode==='heart' && process.env.CAPTURE)await page.screenshot({path:'assets/assessment.png',fullPage:true});
    await page.click('#submit');
    assert.equal(await page.innerText('#stage'),mode==='advanced'?'1 / 5':mode==='heart'?'1 / 3':'1 / 2');
    const calls=[];const listen=r=>calls.push(r.url());
    page.on('request',listen);
    for(let i=0;i<5&&await page.isVisible('#assessment');i++){
     for(const field of await page.locator('#questions input:visible,#questions select:visible').all()){
      const name=await field.getAttribute('name');
      if(await field.evaluate(el=>el.tagName)==='INPUT')await field.fill(({age:'55',trestbps:'127',chol:'222',thalach:'144',oldpeak:'1.2'})[name]);
      else await field.selectOption(name==='cholesterol'?'unknown':name==='thal'?'3':'1');
     }
     await page.click('#submit');
    }
    await page.waitForSelector('#result');
    assert.match(await page.innerText('#result'),mode==='advanced'?/0.267 \/ 1/:mode==='diabetes'?/blood sugar test/:/Questions to clarify/);
    if(width===1280)await page.pdf({path:'/tmp/'+mode+'.pdf'});
    await page.click('#save');
    await page.click('#edit');
    assert.equal(await page.inputValue('[name=age]'),'55');
    await page.click('[type=reset]');
    assert.equal(await page.inputValue('[name=age]'),'');
    page.off('request',listen);assert.deepEqual(calls,[]);
   }
   await go('tools');
   await page.fill('#height input','180');await page.fill('#weight input','81');
   await page.click('#bmi .primary');assert.match(await page.innerText('#answer'),/25 kg/);
   await page.click('#answer button');
   await page.selectOption('#units','Imperial');
   await page.fill('#height input','70');await page.fill('#weight input','180');
   await page.click('#bmi .primary');assert.match(await page.innerText('#answer'),/25.8/);
   for(const n of ['118','122']){
    await page.fill('#first input',n);await page.fill('#secondValue input','75');
    await page.click('#measurement button');
   }
   await go('history');
   assert.equal(await page.locator('.entry').count(),6);
   assert.equal(await page.locator('polyline').count(),2);
   await page.locator('.entry button').first().click();
   page.once('dialog',d=>d.accept());await page.click('#erase');
   assert.equal(await page.locator('.entry').count(),0);
   await go('about');
   await go('research');
   await page.click('#switch button:last-child');
   assert.match(await page.innerText('#note'),/missed 2/);
   await page.locator('#gallery button').first().click();await page.click('dialog button');
   console.log('Passed',width);
  }
  for(const lang of ['ta','si']){
    await go('index');
    await Promise.all([page.waitForNavigation(),page.selectOption('#language',lang)]);
    await go('heart');
    assert.equal(await page.getAttribute('html','lang'),lang);
    assert.notEqual(await page.innerText('#submit'),'Continue');
    await go('diabetes');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
