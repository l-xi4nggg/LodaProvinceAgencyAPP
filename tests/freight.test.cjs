const test=require('node:test'), assert=require('node:assert/strict');
const estimate=require('../site/freight/calculator.js');
const prices=require('../site/freight/prices.js');
const quote=changes=>estimate({origin:'foshan',destination:'pp',mode:'sea',goods:'general',weight:300,length:150,width:100,height:100,...changes},prices);
test('sea promo requires explicit choice and strict volume and density',()=>{
  assert.equal(quote({}).total,223.5);
  assert.equal(quote({goods:'promo'}).total,217.5);
  assert.equal(quote({goods:'promo',destination:'province'}).total,255);
  for(const changes of [{length:100,weight:20},{weight:450},{mode:'road'},{origin:'yiwu'}])
    assert.equal(quote({...changes,goods:'promo'}).error,'promo');
});
test('grams, minimum and volumetric weight',()=>{
  const small={length:10,width:10,height:10,weight:0.2};
  assert.equal(quote(small).total,0.28);
  assert.equal(quote({...small,weight:0.01,length:1}).total,0.14);
  assert.equal(quote({...small,length:30}).quantity,0.5);
  assert.equal(quote({...small,mode:'road',origin:'yiwu',destination:'province'}).total,0.34);
});
test('inclusive thresholds and no general Yiwu road tariff',()=>{
  assert.equal(quote({length:29.99,weight:49.99}).kind,'express');
  assert.equal(quote({length:30,weight:1}).rate,159);
  assert.equal(quote({length:20,weight:50}).rate,159);
  assert.equal(quote({length:100,weight:1000}).rate,149);
  assert.equal(quote({mode:'road',origin:'yiwu'}).error,'consult');
});
test('all regular and heavy routes, both destinations',()=>{
  for(const [i,destination] of ['pp','province'].entries()){
    for(const [origin,mode,regular,bulk] of [['foshan','road',[179,205],[169,195]],['foshan','sea',[159,185],[149,175]],['yiwu','sea',[195,220],[185,210]]]){
      assert.equal(quote({destination,mode,origin,length:50}).rate,regular[i]);
      assert.equal(quote({destination,mode,origin}).rate,bulk[i]);
    }
    for(const origin of ['foshan','yiwu']) for(const mode of ['road','sea']){
      const heavy=quote({destination,mode,origin,weight:2000});
      assert.equal(heavy.quantity,2);
      assert.equal(heavy.rate,(mode==='road'?[179,205]:[169,195])[i]);
      assert.equal(quote({destination,mode,goods:'shopping',weight:2000}).total,2*(mode==='road'?[165,190]:[150,175])[i]);
    }
  }
});
test('no stale totals for excluded cargo or invalid inputs',()=>{
  for(const changes of [{goods:'special'},{goods:'shopping',origin:'yiwu'},{weight:0},{length:-1},{width:Infinity},{height:NaN}])
    assert.ok(quote(changes).error);
});
