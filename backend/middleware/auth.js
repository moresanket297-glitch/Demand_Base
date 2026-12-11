import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
export async function auth(req,res,next) {
 try {
  const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if(!token)return res.status(401).json({error:'Authentication required'});
  const payload=jwt.verify(token,process.env.JWT_SECRET);
  const user=await User.findById(payload.sub);
  if(!user||!user.active)return res.status(401).json({error:'Account unavailable'});
  req.user={id:String(user.id),name:user.name,role:user.role};
  next();
 }catch{return res.status(401).json({error:'Invalid or expired token'});}
}
export const allow=(...roles)=>(req,res,next)=>roles.includes(req.user?.role)?next():res.status(403).json({error:'Insufficient permissions'});
export const asyncHandler=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export const validId=id=>/^[a-f\d]{24}$/i.test(id||'');
