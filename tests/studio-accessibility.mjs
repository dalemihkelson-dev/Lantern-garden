// Vendored from shared studio toolkit source blob 233a0357b65f8359b576bce6a90a9163f57cd954.
// WCAG contrast math for opaque sRGB colours. Touch size is a studio target, not compliance claim.
function rgb(hex){
 if(typeof hex!=="string"||!/^#[0-9a-f]{6}$/i.test(hex))throw Error("expected six-digit hex");
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
}
export function contrast(a,b){const luminance=x=>rgb(x).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function touchTarget(w,h,min=48){if(![w,h,min].every(Number.isFinite)||min<=0||w<0||h<0)throw Error("invalid target");return w>=min&&h>=min}
