// Independent expected-state projection. This is not browser/IndexedDB proof.
export const CASES=Object.freeze(['before-staging','prepare-record','prepare-attachment-part','prepare-attachment-head','prepare-ready','commit-before-pointer','commit-after-pointer']);
export function modelTrial(caseId){
 if(!CASES.includes(caseId))throw Error('INT_CASE');
 const original={active:'base',records:2,attachment:'virtual sample',credentials:'original',history:[],candidate:null,securityRevision:2};
 let durable=structuredClone(original);
 const transaction=(work,abort)=>{const pending=structuredClone(durable);work(pending);if(!abort)durable=pending};
 transaction(t=>{t.candidate={state:'STAGING',records:0,parts:0,heads:0}},caseId==='before-staging');
 if(caseId!=='before-staging'){
  transaction(t=>{t.candidate.records=1},caseId==='prepare-record');
  if(caseId!=='prepare-record'){
   transaction(t=>{t.candidate.parts=1},caseId==='prepare-attachment-part');
   if(caseId!=='prepare-attachment-part'){
    transaction(t=>{t.candidate.heads=1},caseId==='prepare-attachment-head');
    if(caseId!=='prepare-attachment-head'){
     transaction(t=>{t.candidate.state='READY'},caseId==='prepare-ready');
     if(caseId.startsWith('commit-'))transaction(t=>{t.credentials='new';t.history=['base'];if(caseId==='commit-before-pointer')return;t.active='candidate';t.securityRevision++;t.candidate.state='COMMITTED'},true);
    }
   }
  }
 }
 const {candidate,...state}=durable,{candidate:unused,...base}=original;
 const expectedCandidate=caseId==='before-staging'?null:caseId.startsWith('commit-')?'READY':'STAGING';
 return {caseId,scope:'MODEL',allPassed:JSON.stringify(state)===JSON.stringify(base)&&(candidate?.state??null)===expectedCandidate,candidateState:candidate?.state??null,active:durable.active,records:durable.records};
}
