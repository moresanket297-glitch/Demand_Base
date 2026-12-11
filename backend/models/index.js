import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name, required = false) => ({ type: Schema.Types.ObjectId, ref: name, required });
const opts = { timestamps: true };
export const ROLES = ['Admin', 'Sales Manager', 'Sales Representative', 'Marketing Manager'];
export const STAGES = ['New','Contacted','Qualified','Proposal','Negotiation','Converted','Lost'];
export const EVENT_WEIGHTS = Object.freeze({homepage_visit:5,product_page_visit:10,pricing_page_visit:20,brochure_download:15,contact_form_submission:30,repeated_visit:10});
export const User = model('User',new Schema({
 name:{type:String,required:true,trim:true,maxlength:100},
 email:{type:String,required:true,unique:true,lowercase:true,trim:true,match:/^\S+@\S+\.\S+$/},
 passwordHash:{type:String,required:true,select:false},
 role:{type:String,enum:ROLES,default:'Sales Representative'},
 active:{type:Boolean,default:true}
},opts));
export const Company = model('Company',new Schema({
 name:{type:String,required:true,trim:true,maxlength:160},
 website:{type:String,trim:true},industry:{type:String,trim:true},location:{type:String,trim:true},
 employees:{type:Number,min:0,default:0},annualRevenue:{type:Number,min:0,default:0},
 size:{type:String,enum:['Small','Medium','Large'],default:'Small'},
 status:{type:String,enum:['Prospect','Customer','Inactive'],default:'Prospect'},
 intentScore:{type:Number,min:0,max:100,default:0},
 scoreBreakdown:{type:Map,of:Number,default:{}},assignedTo:ref('User')
},opts));
export const Contact = model('Contact',new Schema({
 firstName:{type:String,required:true,trim:true},lastName:{type:String,required:true,trim:true},
 email:{type:String,trim:true,lowercase:true},phone:String,designation:String,
 company:{...ref('Company',true),index:true}
},opts));
export const Lead = model('Lead',new Schema({
 title:{type:String,required:true,trim:true},company:{...ref('Company',true),index:true},
 contact:ref('Contact',true),assignedTo:{...ref('User',true),index:true},
 status:{type:String,enum:STAGES,default:'New'},
 value:{type:Number,min:0,default:0},
 notes:[{text:{type:String,required:true,maxlength:2000},by:ref('User'),at:{type:Date,default:Date.now}}],
 followUpAt:Date
},opts));
export const Activity = model('Activity',new Schema({
 eventId:{type:String,required:true,unique:true},company:{...ref('Company',true),index:true},
 type:{type:String,required:true,enum:Object.keys(EVENT_WEIGHTS)},page:String,
 sessionId:{type:String,required:true},
 metadata:{type:Schema.Types.Mixed,default:{}},
 points:{type:Number,required:true},
 timestamp:{type:Date,default:Date.now}
},opts));
export const Campaign = model('Campaign',new Schema({
 name:{type:String,required:true,trim:true},description:String,targetIndustry:String,targetLocation:String,
 minIntentScore:{type:Number,min:0,max:100,default:0},startDate:Date,endDate:Date,
 status:{type:String,enum:['Draft','Active','Completed'],default:'Draft'},createdBy:ref('User',true)
},opts));
export const CampaignAccount = model('CampaignAccount',new Schema({
 campaign:{...ref('Campaign',true),index:true},company:{...ref('Company',true),index:true}
},opts));
CampaignAccount.schema.index({campaign:1,company:1},{unique:true});
export const Task = model('Task',new Schema({
 title:{type:String,required:true,trim:true},description:String,
 assignedTo:{...ref('User',true),index:true},company:ref('Company'),lead:ref('Lead'),
 dueDate:{type:Date,required:true},
 status:{type:String,enum:['Pending','In Progress','Completed','Overdue'],default:'Pending'}
},opts));
export const Notification = model('Notification',new Schema({
 user:{...ref('User',true),index:true},
 type:{type:String,required:true},message:{type:String,required:true},
 read:{type:Boolean,default:false},data:{type:Schema.Types.Mixed,default:{}}
},opts));
Company.schema.index({name:'text',industry:1});
Lead.schema.index({status:1,createdAt:-1});
Activity.schema.index({company:1,timestamp:-1});
