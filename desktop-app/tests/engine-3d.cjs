const {chromium}=require('playwright');
const assert=require('node:assert/strict');

// An asymmetric tetrahedron makes all three axis changes visually distinct.
const points=[-1,-1,-1, 1,-1,-1, 0,1,-1, 0,0,1];
const indices=[0,2,1,0,1,3,1,2,3,2,0,3];
function glb(){
  const binary=Buffer.concat([Buffer.from(new Float32Array(points).buffer),Buffer.from(indices)]);
  const scene={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{children:[1],translation:[3,2,1]},{name:'Main engine',mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],
    buffers:[{byteLength:binary.length}],bufferViews:[{buffer:0,byteLength:48},{buffer:0,byteOffset:48,byteLength:12}],
    accessors:[{bufferView:0,componentType:5126,count:4,type:'VEC3',min:[-1,-1,-1],max:[1,1,1]},
      {bufferView:1,componentType:5121,count:12,type:'SCALAR'}]};
  const json=JSON.stringify(scene);
  const text=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4));
  const words=(...v)=>Buffer.from(new Uint32Array(v).buffer);
  return Buffer.concat([words(0x46546c67,2,28+binary.length+text.length,text.length,0x4e4f534a),text,words(binary.length,0x004e4942),binary]);
}
function stl(){
  const bytes=Buffer.alloc(284);
  bytes.writeUInt32LE(4,80);
  indices.forEach((v,i)=>{
    for(let c=0;c<3;c++)bytes.writeFloatLE(points[v*3+c],96+50*Math.floor(i/3)+12*(i%3)+4*c);
  });
  return bytes;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(7000);
    const button=name=>page.getByRole('button',{name,exact:true});
    const surface=page.getByTestId('engine-surface');
    async function upload(label,name,buffer){
      const pending=page.waitForEvent('filechooser');
      await button(label).click();
      await (await pending).setFiles({name,mimeType:'application/octet-stream',buffer});
    }
    await page.goto(process.env.ENGINE_TEST_ORIGIN+'/mech/maintenance');
    await upload('Import 3D model','engine.glb',glb());
    await surface.waitFor();
    const origin=process.env.ENGINE_TEST_ORIGIN;
    const token=await page.evaluate(()=>globalThis.__AINAVLOG_DESKTOP__.token);
    async function call(data){
      const response=await page.request.post(origin+'/maintenance',{data,headers:{Origin:origin,'X-AiNavLog-Token':token}});
      const payload=await response.json();
      assert(!payload.error,JSON.stringify(payload));
      return payload;
    }
    await call({op:'save',entry:{id:'engine-test',equipmentId:'main-engine',system:'engine',date:'2026-10-29',
      kind:'Service',description:'Changed engine oil',provider:'Owner',hours:null,parts:'',costMinor:null,
      currency:'CAD',reference:'',notes:'',nextDate:null,nextHours:null}});
    await page.reload();
    await surface.waitFor();
    assert.equal(await button('2D diagrams').count(),0);
    assert.equal(await button('Record completed work').count(),0);
    const session=await page.context().newCDPSession(page);
    const label=page.getByTestId('engine-label').first();
    await label.waitFor();
    await button('Labels').click();
    await label.waitFor({state:'hidden'});
    const initial=await surface.screenshot();
    const views=new Set();
    for(const touch of [false,true]){
      for(const axis of ['X','Y','Z','Free']){
        await button(axis).click();
        const {x,y,width,height}=await surface.boundingBox();
        const start={x:x+width/2,y:y+height/2};
        const end={x:start.x+65,y:start.y+30};
        if(touch){
          for(const [type,touchPoints] of [['touchStart',[start]],['touchMove',[end]],['touchEnd',[]]])
            await session.send('Input.dispatchTouchEvent',{type,touchPoints});
        }else{
          await page.mouse.move(start.x,start.y);await page.mouse.down();
          await page.mouse.move(end.x,end.y);await page.mouse.up();
        }
        const image=await surface.screenshot();
        assert(!initial.equals(image),axis+' did not rotate');
        views.add(image.toString('base64'));
        await button('Reset').click();
        assert(initial.equals(await surface.screenshot()));
      }
      assert.equal(views.size,4);
    }
    await button('Labels').click();
    const center=async locator=>{
      const box=await locator.boundingBox();
      return {x:box.x+box.width/2,y:box.y+box.height/2};
    };
    const overlay=surface.locator('..').locator('svg');
    const dot=overlay.locator('circle').first();
    async function checkLeaders(){
      const stage=await surface.boundingBox();
      const labels=await page.getByTestId('engine-label').all();
      assert(labels.length>0);
      assert.equal(await overlay.locator('circle').count(),labels.length);
      assert.equal(await overlay.locator('line[stroke-dasharray]').count(),labels.length*2);
      for(const l of labels){
        const box=await l.boundingBox();
        assert(stage.width>=600
          ? box.x+box.width<=stage.x+150||box.x>=stage.x+stage.width-150
          : box.y+box.height<=stage.y+48||box.y>=stage.y+stage.height-48,
          'Part labels must remain outside the engine rendering area');
      }
    }
    await checkLeaders();
    const pt=await center(label);
    await page.mouse.move(pt.x,pt.y);
    const service=page.getByTestId('engine-hover').getByText('Description: Changed engine oil',{exact:true});
    await service.waitFor();
    const mid=await center(surface);
    await page.mouse.move(mid.x,mid.y);
    await page.mouse.wheel(0,-185);
    await page.waitForTimeout(200);
    const zoomed=await surface.screenshot();
    const beforePan=await center(dot);
    await page.mouse.down({button:'right'});
    await page.mouse.move(mid.x+34,mid.y+20);
    await page.mouse.up({button:'right'});
    const shifted=await center(dot);
    assert(Math.abs(shifted.x-beforePan.x-34)<8);
    await button('Reset').click();
    assert(!zoomed.equals(await surface.screenshot()));
    const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const pair=(spread,dx)=>[-1,1].map((sign,i)=>({id:i+1,x:mid.x+dx+spread*sign,y:mid.y}));
    await touch('touchStart',pair(40,0));
    await touch('touchMove',pair(65,0));
    const pinched=await surface.screenshot();
    const beforeTouchPan=await center(dot);
    await touch('touchMove',pair(65,30));
    await touch('touchEnd',[]);
    assert(!pinched.equals(await surface.screenshot()));
    assert((await center(dot)).x>beforeTouchPan.x+12);
    await checkLeaders();
    await button('Reset').click();
    assert(!pinched.equals(await surface.screenshot()));
    await touch('touchStart',[pt]);
    await button('Save changes').waitFor();
    await touch('touchEnd',[]);
    await page.getByRole('textbox',{name:'Model',exact:true}).fill('Perkins 4.108');
    await page.clock.setFixedTime(new Date('2026-10-15T12:00:00Z'));
    await button('Date manufactured').tap();
    await button('Choose year').tap();
    await button('Previous 12 years').tap();
    await button('2012').tap();
    await button('February').tap();
    await button('2012-02-29').tap();
    await button('Date installed').tap();
    await button('Previous month').tap();
    await button('2026-09-01').tap();
    await button('Save changes').click();
    await button('Save changes').waitFor({state:'hidden'});
    await page.mouse.move(1,1);
    await page.mouse.move(pt.x,pt.y);
    await service.waitFor();
    const snapshot=await call({op:'list'});
    assert.equal(snapshot.equipment.find(e=>e.id==='main-engine').model,'Perkins 4.108');
    assert.equal(snapshot.entries.filter(e=>e.id==='engine-test'&&e.equipmentId==='main-engine').length,1);
    await page.reload();
    await label.waitFor();
    await surface.tap();
    await page.getByRole('heading',{name:'Main engine',exact:true}).waitFor();
    await page.getByText('Model: Perkins 4.108',{exact:true}).waitFor();
    await page.getByText('Date manufactured: 2012-02-29',{exact:true}).waitFor();
    await page.getByText('Date installed: 2026-09-01',{exact:true}).waitFor();
    await button('View service history').click();
    await page.waitForURL(/mech\/service-history/);
    await button('Record completed work').click();
    await button('Work date').tap();
    assert.equal(await button('Clear').count(),0);
    await button('2026-10-10').tap();
    await button('Save service record').click();
    const warning=page.getByText('Describe the work performed.',{exact:true});
    await warning.waitFor();
    const bounds=await warning.boundingBox();
    assert(bounds.y>=0 && bounds.y+bounds.height<=page.viewportSize().height);
    await page.getByRole('textbox',{name:'Work performed *',exact:true}).fill('Calendar test');
    await button('Save service record').click();
    await page.getByText('2026-10-10 · Service',{exact:true}).waitFor();
    await page.reload();
    await page.getByText('Calendar test',{exact:true}).waitFor();
    const records=(await call({op:'list'})).entries.filter(e=>e.description==='Calendar test');
    assert.equal(records.length,1);
    assert.equal(records[0].equipmentId,'main-engine');
    await page.goto(process.env.ENGINE_TEST_ORIGIN+'/mech/maintenance');
    await upload('Replace 3D model','broken.glb',Buffer.alloc(12));
    await page.getByRole('alert').waitFor();
    await page.reload();
    await page.getByText('engine.glb',{exact:true}).waitFor();
    await button('Labels').click();
    await label.waitFor({state:'hidden'});
    assert(initial.equals(await surface.screenshot()));
    await upload('Replace 3D model','engine.stl',stl());
    await page.getByText('engine.stl',{exact:true}).waitFor();
    await page.setViewportSize({width:1120,height:900});
    await page.reload();
    await page.getByText('engine.stl',{exact:true}).waitFor();
    await surface.click();
    await page.getByRole('heading',{name:'Engine',exact:true}).waitFor();
    await button('Close equipment details').click();
    await page.setViewportSize({width:1040,height:950});
    await upload('Replace 3D model','Perkins.glb',require('node:fs').readFileSync(
      require('node:path').resolve(__dirname,'../../docs/models/Perkins-4.108M-prototype.glb')));
    await page.getByText('Perkins.glb',{exact:true}).waitFor();
    const oil=page.getByTestId('engine-label').filter({hasText:'Oil filter'});
    await oil.waitFor();
    await checkLeaders();
    const anchor=await center(oil);
    await page.mouse.click(anchor.x,anchor.y);
    await page.getByRole('heading',{name:'Oil filter',exact:true}).waitFor();
    await button('Close equipment details').click();
    await button('Y').click();
    await page.mouse.move(anchor.x,anchor.y);
    await page.mouse.down();
    await page.mouse.move(anchor.x+Math.PI/.012,anchor.y);
    await page.mouse.up();
    await oil.waitFor({state:'hidden'});
    await page.getByTestId('engine-label').filter({hasText:'Fuel filter'}).waitFor();
    await checkLeaders();
    await button('Reset').click();
    await button('Labels').click();
    // This location coincides with the modal's edit button on desktop.
    await surface.tap({position:{x:439,y:268}});
    await page.getByRole('heading',{name:'Oil filter',exact:true}).waitFor();
    await button('Edit equipment details').click();
    await page.getByRole('textbox',{name:'Equipment name',exact:true}).fill('Perkins spin-on');
    await button('Save changes').click();
    await button('Save changes').waitFor({state:'hidden'});
    await page.reload();
    await oil.waitFor();
    // Wait for the restored canvas layout to settle before sampling label coordinates.
    await oil.scrollIntoViewIfNeeded();
    await page.mouse.move(1,1);
    const linked=await center(oil);
    await page.mouse.move(linked.x,linked.y);
    await page.getByTestId('engine-hover').getByText('Perkins spin-on',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS: GLB and STL, mouse and touch rotation on every axis, reset, pinch and wheel zoom, pan, hold, part labels, occlusion, service, edits and links after reload.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
