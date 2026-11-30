// Interpret fictional station readings without modifying commissioning or career records.
import {normalizeFieldRecords,recordFieldCommissioning} from './field-commissioning.js';

const readings={
 cargo:[[6,8],[9,7],[5,5],[7,10]],
 garden:[[2,4],[6,4],[4,4],[7,5]],
 observatory:[[2,5],[5,2],[3,3],[1,4]]
};
function scenario(arenaId,variant){
 const pair=Object.hasOwn(readings,arenaId)&&readings[arenaId][variant];
 if(!pair)return null;
 const [a,b]=pair;
 if(arenaId==='cargo')return {
  question:'Compare the manifest with the measured freight load. Which inspection conclusion is supported?',
  clues:[{label:'Freight manifest',value:'Declared load: '+a+' cargo units'},{label:'Load sensor',value:'Measured load: '+b+' cargo units'}],
  options:[{id:'extra',label:'Extra freight detected'},{id:'missing',label:'Freight missing'},{id:'match',label:'Manifest matches the load'}],
  answer:b>a?'extra':b<a?'missing':'match',
  explanation:'The measured load is '+(b>a?'greater than':b<a?'less than':'equal to')+' the declared load.'
 };
 if(arenaId==='garden')return {
  question:'Compare the sample demand with the available nutrient supply. Which greenhouse adjustment is appropriate?',
  clues:[{label:'Plant sample',value:'Required nutrient level: '+a+' units'},{label:'Nutrient sample',value:'Available nutrient level: '+b+' units'}],
  options:[{id:'increase',label:'Increase nutrient supply'},{id:'decrease',label:'Decrease nutrient supply'},{id:'maintain',label:'Maintain current supply'}],
  answer:b<a?'increase':b>a?'decrease':'maintain',
  explanation:'Available nutrients are '+(b<a?'below':b>a?'above':'equal to')+' the sample demand.'
 };
 return {
  question:'The calibration dial uses fictional channel numbers. Which adjustment brings its reading to the reference?',
  clues:[{label:'Reference beacon',value:'Reference channel: '+a},{label:'Calibration beacon',value:'Current channel: '+b}],
  options:[{id:'lower',label:'Lower the calibration channel'},{id:'raise',label:'Raise the calibration channel'},{id:'hold',label:'Keep the current channel'}],
  answer:b>a?'lower':b<a?'raise':'hold',
  explanation:'The current channel is '+(b>a?'higher than':b<a?'lower than':'equal to')+' the reference.'
 };
}

function observed(field,i){
 return Array.isArray(field?.tasks)&&field.tasks.some(t=>t?.id===field.arenaId+'-'+i&&t.visited===true);
}
function completeObservations(field){
 return field?.status==='complete'&&Array.isArray(field.tasks)&&field.tasks.length===2&&observed(field,0)&&observed(field,1);
}

export function createFieldAnalysis(fieldState){
 const {arenaId,variant}=fieldState||{};
 const s=Number.isInteger(variant)?scenario(arenaId,variant):null;
 if(!s)throw new RangeError('Unknown field analysis sector or variant');
 const ready=completeObservations(fieldState);
 return {arenaId,variant,status:ready?'ready':'locked',question:s.question,clues:s.clues.map((c,i)=>({...c,value:observed(fieldState,i)?c.value:'Observation not collected'})),options:s.options,selected:null,feedback:ready?'Interpret both readings to choose a conclusion.':'Collect both field observations to unlock analysis.'};
}

export function applyFieldAnalysisChoice(state,optionId){
 if(state?.status!=='ready')return state;
 const s=scenario(state.arenaId,state.variant);
 if(!s||!s.options.some(o=>o.id===optionId))return state;
 const correct=optionId===s.answer;
 return {...state,selected:optionId,status:correct?'complete':'ready',feedback:correct?'Analysis confirmed. '+s.explanation:'That conclusion does not fit both readings. Compare the two values and try again.'};
}

export function normalizeFieldAnalysisRecords(raw){return normalizeFieldRecords(raw);}

// Separate distinction: require matching, completed observations and the actual
// correct choice. A status flag by itself does not establish a valid analysis.
export function recordFieldAnalysis(raw,fieldState,analysisState){
 const records=normalizeFieldAnalysisRecords(raw);
 const s=analysisState&&scenario(analysisState.arenaId,analysisState.variant);
 if(!s||!completeObservations(fieldState)||fieldState.arenaId!==analysisState.arenaId||fieldState.variant!==analysisState.variant||analysisState.status!=='complete'||analysisState.selected!==s.answer)return {records,firstClear:false};
 return recordFieldCommissioning(records,fieldState,{restored:true});
}
