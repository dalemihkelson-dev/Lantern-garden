// Vendored studio-toolkit performance.mjs, source blob b4debabec7f4e63baba1a53a4111b5077193e177.
// Shared engine-independent performance summaries. Units are milliseconds.
export function summarize(samples, budgetMs=1000/60){
 if(!Array.isArray(samples)||samples.length===0||samples.length>1000000||!Number.isFinite(budgetMs)||budgetMs<=0)throw Error("invalid benchmark input");
 if(samples.some(x=>typeof x!=="number"||!Number.isFinite(x)||x<0))throw Error("invalid frame time");
 const a=samples.slice().sort((x,y)=>x-y),n=a.length;
 const percentile=p=>a[Math.max(0,Math.ceil(p*n)-1)];
 const mean=a.reduce((s,v)=>s+v,0)/n;
 return {count:n,meanMs:mean,p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:a[n-1],overBudget:a.filter(v=>v>budgetMs).length,budgetMs};
}
export function compare(baseline,candidate,budgetMs=1000/60){
 const a=summarize(baseline,budgetMs),b=summarize(candidate,budgetMs);
 return {baseline:a,candidate:b,p95DeltaMs:b.p95Ms-a.p95Ms,p95ChangePct:a.p95Ms===0?null:(b.p95Ms/a.p95Ms-1)*100};
}
