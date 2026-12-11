import 'dotenv/config';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import { User } from './models/index.js';
import { setSocketServer } from './services/notifications.js';
import app from './app.js';
if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)throw new Error('Set JWT_SECRET to a strong random value (32+ characters)');
await connectDB(process.env.MONGO_URI);
const server=http.createServer(app);
const io=new Server(server,{cors:{origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'}});
io.use(async(socket,next)=>{
 try{
  const payload=jwt.verify(socket.handshake.auth.token,process.env.JWT_SECRET);
  const user=await User.findById(payload.sub);
  if(!user||!user.active)throw Error('Unauthorized');
  socket.userId=String(user.id);next();
 }catch{next(new Error('Unauthorized'));}
});
io.on('connection',socket=>socket.join(socket.userId));
setSocketServer(io);
server.listen(Number(process.env.PORT)||5000,()=>console.log('API listening'));
