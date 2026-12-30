// Pure descriptor contract. Keep this module free of DOM, canvas and gameplay imports.
export const DISTRICT_SCHEMA_VERSION=1;

const COLLECTIONS=['buildings','props','relays','hostiles','exits','milestones'];
const ID_COLLECTIONS=['buildings','relays','hostiles','exits','milestones'];

function record(value,path){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError(path+' must be an object.');
 return value;
}
function label(value,path){
 if(typeof value!=='string'||!value.trim())throw new TypeError(path+' must be a non-empty string.');
 return value;
}
function schemaInteger(value,path,{min=0}={}){
 if(!Number.isSafeInteger(value)||value<min)throw new TypeError(path+' must be an integer greater than or equal to '+min+'.');
 return value;
}
function identifier(value,path){
 if(typeof value==='string'&&value.trim())return String(value);
 if(typeof value==='number'&&Number.isSafeInteger(value))return String(value);
 throw new TypeError(path+' must be a non-empty string or safe integer.');
}
function position(value,path){
 record(value,path);
 return {
  x:schemaInteger(value.x,path+'.x'),
  y:schemaInteger(value.y,path+'.y')
 };
}
function schemaInsideWorld(point,bounds,path){
 if(point.x<0||point.y<0||point.x>=bounds.cols||point.y>=bounds.rows){
  throw new RangeError(path+' must be inside the '+bounds.cols+'Ã—'+bounds.rows+' world.');
 }
 return point;
}
function insideMovementBounds(point,bounds,path){
 if(point.x<bounds.x||point.y<bounds.y||
    ¶»§q«^