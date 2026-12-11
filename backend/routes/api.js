import {Router} from 'express';
import {User,Company,Contact,Lead,Activity,Campaign,CampaignAccount,Task,Notification,EVENT_WEIGHTS} from '../models/index.js';
import {auth,allow,asyncHandler,validId} from '../middleware/auth.js';
import {register,login,me,updateProfile,changePassword} from '../controllers/auth.js';
import {computeIntent,intentLabel} from '../services/intent.js';
import {notify} from '../services/notifications.js';
const router=Router();
const manager=['Admin','Sales Manager'],editor=['Admin','Sales Manager','Marketing Manager'],marketer=['Admin','Marketing Manager'];
const safe=asyncHandler;
const invalid=(res,msg)=>res.status(400).json({error:msg});
const permittedCompany=req=>req.user.role==='Sales Representative'?{assignedTo:req.user.id}:{};
const permittedLead=req=>req.user.role==='Sales Representative'?{assignedTo:req.user.id}:{};
const escapeRegExp=str=>str.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
async function list(req,res,Model,filter={},sort={createdAt:-1}){
 const page=Math.max(1,Math.min(10000,parseInt(req.query.page,10)||1));
 const limit=Math.max(1,Math.min(100,parseInt(req.query.limit,10)||20));
 const [items,total]=await Promise.all([Model.find(filter).sort(sort).skip((page-1)*limit).limit(limit).lean(),Model.countDocuments(filter)]);
 res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
}
router.post('/auth/register',register);
router.post('/auth/login',login);
router.use(auth);
router.get('/auth/me',me);
router.put('/auth/profile',updateProfile);
router.put('/auth/password',changePassword);
router.get('/users',allow('Admin','Sales Manager'),safe(async(req,res)=>{
 const f=req.user.role==='Sales Manager'?{role:'Sales Representative'}:{};
 const users=await User.find(f).select('name email role active createdAt').sort({createdAt:-1}).lean();
 res.json({items:users,total:users.length});
}));
router.patch('/users/:id/role',allow('Admin'),safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid user ID');
 const role=req.body.role;
 if(!['Admin','Sales Manager','Sales Representative','Marketing Manager'].includes(role))return invalid(res,'Invalid role');
 if(req.params.id===req.user.id&&role!=='Admin')return invalid(res,'Cannot remove your own administrator role');
 const u=await User.findByIdAndUpdate(req.params.id,{role},{new:true,runValidators:true}).select('name email role active');
 if(!u)return res.status(404).json({error:'User not found'});
 res.json(u);
}));
router.get('/companies',safe(async(req,res)=>{
 const f=permittedCompany(req);
 if(req.query.search)f.name={$regex:escapeRegExp(String(req.query.search).slice(0,100)),$options:'i'};
 for(const key of ['industry','location','size','status'])if(req.query[key])f[key]=req.query[key];
 const order={intent:'intentScore',revenue:'annualRevenue',name:'name',recent:'createdAt'};
 const field=order[req.query.sort]||'createdAt';
 await list(req,res,Company,f,{[field]:field==='name'?1:-1});
}));
router.post('/companies',allow(...editor),safe(async(req,res)=>{
 const allowed=['name','website','industry','location','employees','annualRevenue','size','status','assignedTo'];
 const data=Object.fromEntries(Object.entries(req.body).filter(([k])=>allowed.includes(k)));
 if(!data.name)return invalid(res,'Company name required');
 const company=await Company.create(data);
 res.status(201).json(company);
}));
router.get('/companies/:id',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid company ID');
 const company=await Company.findOne({_id:req.params.id,...permittedCompany(req)});
 if(!company)return res.status(404).json({error:'Company not found'});
 const [contacts,activities]=await Promise.all([
  Contact.find({company:company.id}).limit(100).lean(),
  Activity.find({company:company.id}).sort({timestamp:-1}).limit(100).lean()
 ]);
 res.json({company,contacts,activities,intentLabel:intentLabel(company.intentScore)});
}));
router.put('/companies/:id',allow(...editor),safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid company ID');
 const allowed=['name','website','industry','location','employees','annualRevenue','size','status','assignedTo'];
 const data=Object.fromEntries(Object.entries(req.body).filter(([k])=>allowed.includes(k)));
 const company=await Company.findByIdAndUpdate(req.params.id,data,{new:true,runValidators:true});
 if(!company)return res.status(404).json({error:'Company not found'});
 res.json(company);
}));
router.delete('/companies/:id',allow('Admin'),safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid company ID');
 const count=await Promise.all([Contact.exists({company:req.params.id}),Lead.exists({company:req.params.id}),Activity.exists({company:req.params.id}),CampaignAccount.exists({company:req.params.id})]);
 if(count.some(Boolean))return res.status(409).json({error:'Company has related records; mark it Inactive instead'});
 const company=await Company.findByIdAndDelete(req.params.id);
 if(!company)return res.status(404).json({error:'Company not found'});
 res.json({deleted:true});
}));
router.get('/contacts',safe(async(req,res)=>{
 const f={};
 if(req.query.company){
  if(!validId(req.query.company))return invalid(res,'Invalid company ID');
  f.company=req.query.company;
 }
 if(req.user.role==='Sales Representative'){
  const ids=await Company.find(permittedCompany(req)).distinct('_id');
  f.company={$in:req.query.company?ids.filter(id=>String(id)===req.query.company):ids};
 }
 if(req.query.search)f.$or=['firstName','lastName','email'].map(k=>({[k]:{$regex:escapeRegExp(String(req.query.search).slice(0,100)),$options:'i'}}));
 await list(req,res,Contact,f);
}));
router.post('/contacts',safe(async(req,res)=>{
 const {firstName,lastName,email,phone,designation,company}=req.body;
 if(!validId(company))return invalid(res,'Invalid company ID');
 if(!await Company.exists({_id:company,...permittedCompany(req)}))return res.status(404).json({error:'Company not found'});
 const contact=await Contact.create({firstName,lastName,email,phone,designation,company});
 res.status(201).json(contact);
}));
router.put('/contacts/:id',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid contact ID');
 const old=await Contact.findById(req.params.id);
 if(!old)return res.status(404).json({error:'Contact not found'});
 if(!await Company.exists({_id:old.company,...permittedCompany(req)}))return res.status(403).json({error:'Forbidden'});
 const allowed=['firstName','lastName','email','phone','designation'];
 const data=Object.fromEntries(Object.entries(req.body).filter(([k])=>allowed.includes(k)));
 const contact=await Contact.findByIdAndUpdate(req.params.id,data,{new:true,runValidators:true});res.json(contact);
}));
router.delete('/contacts/:id',allow(...editor),safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid contact ID');
 if(await Lead.exists({contact:req.params.id}))return res.status(409).json({error:'Contact linked to a lead'});
 const c=await Contact.findByIdAndDelete(req.params.id);
 if(!c)return res.status(404).json({error:'Contact not found'});
 res.json({deleted:true});
}));
router.get('/leads',safe(async(req,res)=>{
 const f=permittedLead(req);
 if(req.query.status)f.status=req.query.status;
 await list(req,res,Lead,f);
}));
router.post('/leads',allow(...manager),safe(async(req,res)=>{
 const {title,company,contact,assignedTo,value,followUpAt}=req.body;
 if(![company,contact,assignedTo].every(validId))return invalid(res,'Invalid referenced ID');
 const [c,p,u]=await Promise.all([Company.findById(company),Contact.findOne({_id:contact,company}),User.findOne({_id:assignedTo,role:'Sales Representative',active:true})]);
 if(!c||!p||!u)return invalid(res,'Valid company, related contact and active sales representative required');
 const lead=await Lead.create({title,company,contact,assignedTo,value,followUpAt});
 await notify(assignedTo,'lead_assigned','A new lead has been assigned',{lead:lead.id});
 res.status(201).json(lead);
}));
router.put('/leads/:id',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid lead ID');
 const lead=await Lead.findOne({_id:req.params.id,...permittedLead(req)});
 if(!lead)return res.status(404).json({error:'Lead not found'});
 const {status,note,followUpAt,assignedTo,title,value}=req.body;
 if(status!==undefined)lead.status=status;
 if(followUpAt!==undefined)lead.followUpAt=followUpAt;
 if(typeof note==='string'&&note.trim())lead.notes.push({text:note.trim(),by:req.user.id});
 if(manager.includes(req.user.role)){
  if(title!==undefined)lead.title=title;if(value!==undefined)lead.value=value;
  if(assignedTo!==undefined){
   if(!validId(assignedTo)||!await User.exists({_id:assignedTo,role:'Sales Representative',active:true}))return invalid(res,'Invalid assignee');
   lead.assignedTo=assignedTo;
  }
 }
 const statusChanged=lead.isModified('status'),assignmentChanged=lead.isModified('assignedTo');
 await lead.save();
 if(statusChanged)await notify(lead.assignedTo,'lead_status','Lead status updated: '+lead.status,{lead:lead.id});
 if(assignmentChanged)await notify(lead.assignedTo,'lead_assigned','A lead has been assigned',{lead:lead.id});
 res.json(lead);
}));
router.get('/activities',safe(async(req,res)=>{
 const f={};
 if(req.query.company){if(!validId(req.query.company))return invalid(res,'Invalid company ID');f.company=req.query.company;}
 if(req.user.role==='Sales Representative'){
  const ids=await Company.find(permittedCompany(req)).distinct('_id');
  f.company={$in:req.query.company?ids.filter(id=>String(id)===req.query.company):ids};
 }
 await list(req,res,Activity,f,{timestamp:-1});
}));
router.post('/activities',allow(...editor),safe(async(req,res)=>{
 const {eventId,company,type,page,sessionId,metadata}=req.body;
 if(!validId(company)||typeof eventId!=='string'||eventId.length<8||eventId.length>128||
    typeof sessionId!=='string'||sessionId.length<3||sessionId.length>128||!Object.hasOwn(EVENT_WEIGHTS,type))
  return invalid(res,'Invalid activity event');
 if(!await Company.exists({_id:company}))return res.status(404).json({error:'Company not found'});
 let activity;
 try{activity=await Activity.create({eventId,company,type,page,sessionId,metadata,points:EVENT_WEIGHTS[type]});}
 catch(err){
  if(err.code===11000){
   const old=await Activity.findOne({eventId});
   return res.json({duplicate:true,activity:old});
  }
  throw err;
 }
 const events=await Activity.find({company}).select('type').lean();
 const {score,breakdown}=computeIntent(events);
 const updated=await Company.findByIdAndUpdate(company,{intentScore:score,scoreBreakdown:breakdown},{new:true});
 if(updated&&score>=70&&score-EVENT_WEIGHTS[type]<70){
  const managers=await User.find({role:{$in:['Admin','Sales Manager']},active:true}).select('_id');
  await Promise.all(managers.map(u=>notify(u.id,'high_intent',updated.name+' is a high-intent account',{company:updated.id})));
 }
 res.status(201).json({activity,score,breakdown,classification:intentLabel(score)});
}));
router.get('/campaigns',safe(async(req,res)=>list(req,res,Campaign)));
router.post('/campaigns',allow(...marketer),safe(async(req,res)=>{
 const {name,description,targetIndustry,targetLocation,minIntentScore,startDate,endDate,status}=req.body;
 const campaign=await Campaign.create({name,description,targetIndustry,targetLocation,minIntentScore,startDate,endDate,status,createdBy:req.user.id});
 res.status(201).json(campaign);
}));
router.put('/campaigns/:id',allow(...marketer),safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid campaign ID');
 const fields=['name','description','targetIndustry','targetLocation','minIntentScore','startDate','endDate','status'];
 const data=Object.fromEntries(Object.entries(req.body).filter(([k])=>fields.includes(k)));
 const campaign=await Campaign.findByIdAndUpdate(req.params.id,data,{new:true,runValidators:true});
 if(!campaign)return res.status(404).json({error:'Campaign not found'});
 res.json(campaign);
}));
router.get('/campaigns/:id',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid campaign ID');
 const campaign=await Campaign.findById(req.params.id);
 if(!campaign)return res.status(404).json({error:'Campaign not found'});
 const accounts=await CampaignAccount.find({campaign:campaign.id}).populate('company').lean();
 res.json({campaign,accounts});
}));
router.get('/campaigns/:id/matches',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid campaign ID');
 const c=await Campaign.findById(req.params.id);
 if(!c)return res.status(404).json({error:'Campaign not found'});
 const f={intentScore:{$gte:c.minIntentScore}};
 if(c.targetIndustry)f.industry=c.targetIndustry;
 if(c.targetLocation)f.location=c.targetLocation;
 await list(req,res,Company,f);
}));
router.post('/campaigns/:id/accounts',allow(...marketer),safe(async(req,res)=>{
 if(!validId(req.params.id)||!validId(req.body.company))return invalid(res,'Invalid ID');
 if(!await Campaign.exists({_id:req.params.id})||!await Company.exists({_id:req.body.company}))return res.status(404).json({error:'Campaign or company not found'});
 await CampaignAccount.updateOne({campaign:req.params.id,company:req.body.company},{$setOnInsert:{campaign:req.params.id,company:req.body.company}},{upsert:true});
 res.status(201).json({campaign:req.params.id,company:req.body.company});
}));
router.get('/tasks',safe(async(req,res)=>{
 const f=req.user.role==='Sales Representative'?{assignedTo:req.user.id}:{};
 if(req.query.status)f.status=req.query.status;
 await list(req,res,Task,f);
}));
router.post('/tasks',safe(async(req,res)=>{
 const {title,description,company,lead,dueDate}=req.body;
 const assignedTo=req.body.assignedTo||req.user.id;
 if(req.user.role==='Sales Representative'&&String(assignedTo)!==req.user.id)return res.status(403).json({error:'Cannot assign tasks to other users'});
 if(!validId(assignedTo)||!await User.exists({_id:assignedTo,active:true}))return invalid(res,'Invalid assignee');
 if(company&&(!validId(company)||!await Company.exists({_id:company,...permittedCompany(req)})))return invalid(res,'Invalid company');
 if(lead&&(!validId(lead)||!await Lead.exists({_id:lead,...permittedLead(req)})))return invalid(res,'Invalid lead');
 const task=await Task.create({title,description,assignedTo,company,lead,dueDate});
 res.status(201).json(task);
}));
router.patch('/tasks/:id',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid task ID');
 const fields=['title','description','dueDate','status'];
 const data=Object.fromEntries(Object.entries(req.body).filter(([k])=>fields.includes(k)));
 const filter={_id:req.params.id,...(req.user.role==='Sales Representative'?{assignedTo:req.user.id}:{})};
 const task=await Task.findOneAndUpdate(filter,data,{new:true,runValidators:true});
 if(!task)return res.status(404).json({error:'Task not found'});
 res.json(task);
}));
router.get('/notifications',safe(async(req,res)=>list(req,res,Notification,{user:req.user.id})));
router.patch('/notifications/:id/read',safe(async(req,res)=>{
 if(!validId(req.params.id))return invalid(res,'Invalid notification ID');
 const n=await Notification.findOneAndUpdate({_id:req.params.id,user:req.user.id},{read:true},{new:true});
 if(!n)return res.status(404).json({error:'Notification not found'});
 res.json(n);
}));
router.get('/analytics/dashboard',safe(async(req,res)=>{
 const companyFilter=permittedCompany(req),leadFilter=permittedLead(req);
 const [companies,leads,activeCampaigns,leadsByStatus,companiesByIndustry]=await Promise.all([
  Company.find(companyFilter).lean(),Lead.find(leadFilter).lean(),
  Campaign.countDocuments({status:'Active'}),
  Lead.aggregate([{$match:leadFilter},{$group:{_id:'$status',count:{$sum:1}}}]),
  Company.aggregate([{$match:companyFilter},{$group:{_id:'$industry',count:{$sum:1}}},{$sort:{count:-1}},{$limit:10}])
 ]);
 const companyIds=companies.map(c=>c._id),contacts=await Contact.countDocuments({company:{$in:companyIds}});
 const converted=leads.filter(l=>l.status==='Converted').length;
 const pipeline=leads.filter(l=>!['Converted','Lost'].includes(l.status)).reduce((s,l)=>s+(l.value||0),0);
 res.json({metrics:{
  companies:companies.length,contacts,leads:leads.length,
  highIntent:companies.filter(c=>c.intentScore>=70).length,activeCampaigns,converted,
  conversionRate:leads.length?Math.round(converted/leads.length*10000)/100:0,pipeline
 },leadsByStatus,companiesByIndustry,
 highIntentCompanies:companies.filter(c=>c.intentScore>=70).sort((a,b)=>b.intentScore-a.intentScore).slice(0,10).map(c=>({id:c._id,name:c.name,score:c.intentScore}))
 });
}));
export default router;
