export const API=import.meta.env.VITE_API_URL||'http://localhost:5000';
export async function request(path,{method='GET',data,token}={}){
 const response=await fetch(API+'/api'+path,{
  method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
  ...(data!==undefined?{body:JSON.stringify(data)}:{})
 });
 let result={};try{result=await response.json();}catch{}
 if(!response.ok)throw new Error(result.error||'Request failed');
 return result;
}
