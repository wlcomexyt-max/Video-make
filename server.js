require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const app = express();
const upload = multer({storage: multer.memoryStorage(), limits:{fileSize:15*1024*1024}});
app.use(express.json({limit:'20mb'}));
app.use(express.static(path.join(__dirname,'public')));
const OUT=path.join(__dirname,'outputs');
const MODEL='gemini-3-pro-image-preview';
app.get('/api/status',(req,res)=>res.json({configured:!!process.env.GEMINI_API_KEY}));
async function gemini(contents, model=MODEL){
  if(!process.env.GEMINI_API_KEY) throw new Error('API key missing. Set GEMINI_API_KEY in .env');
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts:contents}],generationConfig:{responseModalities:['TEXT','IMAGE']}})});
  const data=await r.json(); if(!r.ok) throw new Error(data.error?.message||`Google API error ${r.status}`); return data;
}
app.post('/api/generate-image',upload.single('image'),async(req,res)=>{
 try{
  if(!req.file) return res.status(400).json({error:'Frame image missing'});
  const prompt=req.body.prompt||'Recreate this frame as an original cinematic visual. Preserve the subject, action, camera angle and broad composition, but do not reproduce logos or copyrighted text.';
  const parts=[{text:prompt},{inlineData:{mimeType:req.file.mimetype,data:req.file.buffer.toString('base64')}}];
  const data=await gemini(parts);
  const p=data.candidates?.[0]?.content?.parts||[]; const img=p.find(x=>x.inlineData?.data);
  if(!img) throw new Error(p.map(x=>x.text||'').join('\n')||'Model did not return an image. Check model access and billing.');
  res.json({image:`data:${img.inlineData.mimeType||'image/png'};base64,${img.inlineData.data}`});
 }catch(e){res.status(500).json({error:e.message});}
});
app.post('/api/generate-script',async(req,res)=>{
 try{
  const topic=String(req.body.topic||'').slice(0,2000); if(!topic) return res.status(400).json({error:'Topic required'});
  const data=await gemini([{text:`Create an original, fact-conscious YouTube documentary script about: ${topic}. Return natural Hinglish and English versions, each 40-60 seconds, with a hook, concise narration, scene-by-scene visual suggestions, and a note listing facts that need verification. Do not invent facts.`}], 'gemini-2.5-flash');
  res.json({text:(data.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('\n')});
 }catch(e){res.status(500).json({error:e.message});}
});
app.post('/api/render-video',async(req,res)=>{
 try{
  const {frames,duration}=req.body; if(!Array.isArray(frames)||!frames.length) return res.status(400).json({error:'No generated frames'});
  const {spawn}=require('child_process'); const id=Date.now().toString(); const dir=path.join(OUT,id); fs.mkdirSync(dir,{recursive:true});
  frames.forEach((f,i)=>{const m=String(f).match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/); if(!m) throw new Error('Invalid frame '+(i+1)); fs.writeFileSync(path.join(dir,`frame${String(i).padStart(3,'0')}.png`),Buffer.from(m[2],'base64'));});
  const seconds=Math.max(1,Math.min(15,Number(duration)||3)); const list=frames.map((_,i)=>`file 'frame${String(i).padStart(3,'0')}.png'\nduration ${seconds}`).join('\n')+`\nfile 'frame${String(frames.length-1).padStart(3,'0')}.png'\n`;
  fs.writeFileSync(path.join(dir,'list.txt'),list);
  const out=path.join(dir,'recreated-video.mp4'); const ff=spawn('ffmpeg',['-y','-f','concat','-safe','0','-i','list.txt','-vf','scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2','-r','30','-pix_fmt','yuv420p','-c:v','libx264','-movflags','+faststart',out],{cwd:dir});
  let err=''; ff.stderr.on('data',d=>err+=d); ff.on('close',code=>{if(code!==0)return res.status(500).json({error:'FFmpeg failed. Install FFmpeg on the server. '+err.slice(-500)}); res.json({url:`/outputs/${id}/recreated-video.mp4`});});
 }catch(e){res.status(500).json({error:e.message});}
});
app.use('/outputs',express.static(OUT));
const port=process.env.PORT||3000; app.listen(port,'0.0.0.0',()=>console.log(`FrameForge running on port ${port}`));
