import { Notification } from '../models/index.js';
let socketServer;
export function setSocketServer(io){socketServer=io;}
export async function notify(user,type,message,data={}){
 if(!user)return;
 const record=await Notification.create({user,type,message,data});
 socketServer?.to(String(user)).emit('notification',record.toJSON());
 return record;
}
