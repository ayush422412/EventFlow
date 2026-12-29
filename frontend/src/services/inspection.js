// Short-lived, per-tab inspection only. Never persist tester credentials.
const cache=new Map();
function redact(text,token){
  if(!text)return text;
  if(token)text=text.replaceAll(token,"[hidden]");
  try {
    return JSON.stringify(JSON.parse(text),(key,value)=>/pass|auth|cookie|token|secret|key/i.test(key)?"[hidden]":value,2);
  }catch{return text;}
}
export function remember(user,id,result,token){
  if(cache.size>=30)cache.delete(cache.keys().next().value);
  cache.set(user+":"+id,{
    headers:redact(JSON.stringify(result.headers),token),
    body:redact(result.requestBody,token),
    responseHeaders:redact(JSON.stringify(result.responseHeaders),token),
    response:redact(result.response,token)
  });
}
export const inspect=(user,id)=>cache.get(user+":"+id);
export const clearInspection=()=>cache.clear();
