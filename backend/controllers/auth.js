import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { asyncHandler } from '../middleware/auth.js';
const publicUser=u=>({id:String(u.id),name:u.name,email:u.email,role:u.role});
const issueToken=u=>jwt.sign({sub:String(u.id)},process.env.JWT_SECRET,{expiresIn:'8h'});
export const register=asyncHandler(async(req,res)=>{
 const {name,email,password}=req.body;
 if(typeof name!=='string'||name.trim().length<2||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8)
  return res.status(400).json({error:'Valid name, email and password (8+ characters) required'});
 if(await User.exists({email:email.toLowerCase().trim()}))return res.status(409).json({error:'Email already registered'});
 const existing=await User.countDocuments();
 const role=existing===0?'Admin':'Sales Representative';
 const user=await User.create({name:name.trim(),email:email.toLowerCase().trim(),passwordHash:await bcrypt.hash(password,12),role});
 res.status(201).json({token:issueToken(user),user:publicUser(user)});
});
export const login=asyncHandler(async(req,res)=>{
 const {email,password}=req.body;
 if(typeof email!=='string'||typeof password!=='string')return res.status(400).json({error:'Email and password required'});
 const user=await User.findOne({email:email.toLowerCase().trim()}).select('+passwordHash');
 if(!user||!user.active||!(await bcrypt.compare(password,user.passwordHash)))return res.status(401).json({error:'Invalid credentials'});
 res.json({token:issueToken(user),user:publicUser(user)});
});
export const me=asyncHandler(async(req,res)=>res.json({user:publicUser(await User.findById(req.user.id))}));
export const updateProfile=asyncHandler(async(req,res)=>{
 if(typeof req.body.name!=='string'||req.body.name.trim().length<2)return res.status(400).json({error:'Valid name required'});
 const user=await User.findByIdAndUpdate(req.user.id,{name:req.body.name.trim()},{new:true,runValidators:true});
 res.json({user:publicUser(user)});
});
export const changePassword=asyncHandler(async(req,res)=>{
 const {currentPassword,newPassword}=req.body;
 if(typeof currentPassword!=='string'||typeof newPassword!=='string'||newPassword.length<8)return res.status(400).json({error:'Valid current and new passwords (8+ characters) required'});
 const user=await User.findById(req.user.id).select('+passwordHash');
 if(!(await bcrypt.compare(currentPassword,user.passwordHash)))return res.status(400).json({error:'Incorrect current password'});
 user.passwordHash=await bcrypt.hash(newPassword,12);await user.save();res.json({message:'Password changed'});
});
