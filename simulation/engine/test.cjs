const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function load(id,api){
  const code=html.split('<script id="'+id+'">')[1].split('</script>')[0];
  return vm.runInNewContext(code+'\n({'+api+'})');
}
const {engineNetwork,signals}=load('engine-network','engineNetwork,signals');
const {dataHub,decode}=load('datahub-pro','dataHub,decode');
function sample(fault='',seq=0){
  const {rapid,dynamic}=engineNetwork(signals([2100,340,82,91],fault),4500000,seq);
  return rapid.concat(dynamic);
}
const packets=sample();
assert.equal(packets.length,5);
assert.equal(packets[0].id,'09F20023');
assert.equal(packets[1].id,'09F20123');
assert.equal(packets[0].bytes.join(','),'0,208,32,255,255,127,255,255');
assert.equal(packets[1].bytes.join(','),'0,26,0,72,13,58,14,187');
for(let seq=0;seq<8;seq++){
  const n=decode(sample('',seq));
  assert.equal(n.rpm,2100);
  assert.equal(n.oilKPa,340);
  assert.equal(n.coolantC,82);
  assert.equal(n.hours,1250);
  assert(Math.abs(n.oilC-91)<.06);
}
for(const [name,key] of [['rpm','rpm'],['oil','oilKPa'],['temp','coolantC']])
  assert.equal(decode(sample(name))[key],null);
assert.equal(decode(packets.slice(0,4)),null);
const mixed=sample(); mixed[3]=sample('',1)[3];assert.equal(decode(mixed),null);
assert.equal(dataHub('linked',packets,0).tracking.rpm,2100);
assert.equal(dataHub('linked',[],0).tracking,null);
assert.equal(dataHub('off',packets,0).local0183,null);
const independent=dataHub('sample',[],0);
assert.equal(independent.tracking.rpm,1450);
assert.equal(independent.tracking.oilKPa,270);
assert.equal(independent.tracking.hours,200);
assert.equal(independent.local0183,dataHub('linked',packets,0).local0183);
assert.match(independent.local0183,/^\$GPGLL,.*\*[A-F0-9]{2}$/);
console.log('PASS isolated engine and DataHub, PGN encoding, missing inputs, sequence and GPS output');
