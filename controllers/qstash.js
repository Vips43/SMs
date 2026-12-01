import { Client } from "@upstash/qstash";
import { Router } from "express";
import User from "../models/userModel";

const client = new Client({
  baseUrl: process.env.QSTASH_URL,
  token: process.env.QSTASH_TOKEN,
});

async function scheduleDutyNotification(userId, nextdutytime) {
  await client.publish({
    url: "https://s-ms.vercel.app",
    body: { hello: "world", userId },
    notBefore: nextdutytime,
  });
}

const router = Router()
router.post("/send-single",async(req,res)=>{
  const {userId}=req.body;
  const user = await User.findById(userId).select("fcmTokens duty");

  if(user&&user.fcmTokens.length>0){
    
  }
})