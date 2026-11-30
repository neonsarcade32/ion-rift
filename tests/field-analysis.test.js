import test from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_LAYOUTS} from '../src/arena-layouts.js';
import {createFieldCommissioning,advanceFieldCommissioning,normalizeFieldRecords} from '../src/field-commissioning.js';
import {createFieldAnalysis,applyFieldAnalysisChoice,normalizeFieldAnalysisRecords,recordFieldAnalysis} from '../src/field-analysis.js';

const expected={cargo:['extra','missing','match','extra'],garden:['decrease','increase','maintain','increase'],observatory:['lower','raise','hold','lower']};
function visit(s,i){const t=s.tasks[i];return advanceFieldCommissioning(s,{x:t.x,y:1.7,z:t.z});}

test('all twelve scenarios reveal clues only after collection and require both observations',()=>{
 for(const layout of ARENA_LAYOUTS)for(let v=0;v<4;v++)for(const order of [[0,1],[1,0]]){
  let field=createFieldCommissioning(layout,v);
  const initial=createFieldAnalysis(field);
  assert.equal(initial.status,'locked');
  assert.ok(initial.clues.every(c=>c.value==='Observation not collected'));
  field=visit(field,order[0]);
  const partial=createFieldAnalysis(field);
  assert.equal(partial.status,'locked');
  assert.notEqual(partial.clues[order[0]].value,'Observation not collected');
  assert.equal(partial.clues[order[1]].value,'Observation not collected');
  assert.equal(applyFieldAnalysisChoice(partial,expected[layout.id][v]),partial);
  field=visit(field,order[1]);
  const ready=createFieldAnalysis(field);
  assert.equal(ready.status,'ready');
  assert.equal(ready.options.length,3);
  assert.ok(ready.clues.every(c=>c.value!=='Observation not collected'));
 }
});

test('every wrong choice is reversible and the intended interpretation is unique',()=>{
 for(const layout of ARENA_LAYOUTS)for(let v=0;v<4;v++){
  const field=visit(visit(createFieldCommissioning(layout,v),0),1);
  const ready=createFieldAnalysis(field),answer=expected[layout.id][v];
  assert.equal(applyFieldAnalysisChoice(ready,'invalid'),ready);
  for(const option of ready.options){
   const result=applyFieldAnalysisChoice(ready,option.id);
   assert.equal(result.status,option.id===answer?'complete':'ready');
   if(option.id!==answer){
    assert.match(result.feedback,/try again/);
    assert.equal(applyFieldAnalysisChoice(result,answer).status,'complete');
   }
  }
  assert.equal(ready.selected,null);
  const done=applyFieldAnalysisChoice(ready,answer);
  assert.equal(applyFieldAnalysisChoice(done,'invalid'),done);
 }
});

test('separate distinction validates observations, correct selection and matching variant',()=>{
 let records=normalizeFieldAnalysisRecords(undefined);
 for(const layout of ARENA_LAYOUTS)for(let v=0;v<4;v++){
  const partial=visit(createFieldCommissioning(layout,v),0),field=visit(partial,1);
  const ready=createFieldAnalysis(field),done=applyFieldAnalysisChoice(ready,expected[layout.id][v]);
  assert.equal(recordFieldAnalysis(records,partial,done).firstClear,false);
  assert.equal(recordFieldAnalysis(records,field,ready).firstClear,false);
  assert.equal(recordFieldAnalysis(records,field,{...done,selected:'wrong'}).firstClear,false);
  assert.equal(recordFieldAnalysis(records,field,{...done,variant:(v+1)%4}).firstClear,false);
  assert.equal(recordFieldAnalysis(records,{...field,tasks:[field.tasks[0],field.tasks[0]]},done).firstClear,false);
  const next=recordFieldAnalysis(records,field,done);
  assert.equal(next.firstClear,true);
  records=normalizeFieldAnalysisRecords(JSON.parse(JSON.stringify(next.records)));
  assert.equal(recordFieldAnalysis(records,field,done).firstClear,false);
 }
 assert.equal(records.cleared.length,12);
 assert.deepEqual(normalizeFieldRecords(undefined),{version:1,cleared:[]});
 assert.deepEqual(normalizeFieldAnalysisRecords({cleared:['cargo:0','cargo:0','invalid']}),{version:1,cleared:['cargo:0']});
});
