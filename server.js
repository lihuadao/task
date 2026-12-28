const express = require('express');
const path = require('path');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// 持久化json文件
const DB_FILE = './db.json';
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({
    adminPwd: "123456",
    users: [],
    tasks: [],
    submits: []
  }, null, 2));
}
function readDB() {
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}
function saveDB(obj) {
  fs.writeFileSync(DB_FILE, JSON.stringify(obj,null,2));
}

// 文件上传
const storage = multer.diskStorage({
  destination: (req,file,cb)=>cb(null,'./upload'),
  filename:(req,file,cb)=>cb(null,Date.now()+"_"+file.originalname)
})
if(!fs.existsSync('./upload')) fs.mkdirSync('./upload');
const upload = multer({storage});

// ==========接口开始============
//管理员登录
app.post('/api/admin/login',(req,res)=>{
  const db = readDB();
  if(req.body.password === db.adminPwd){
    res.json({ok:true})
  }else{
    res.json({ok:false,msg:"密码错误"})
  }
})

//用户登录注册
app.post('/api/user/login',(req,res)=>{
  const {nick,pwd} = req.body;
  const db = readDB();
  let u = db.users.find(x=>x.nick===nick);
  if(u){
    if(u.pwd !== pwd) return res.json({ok:false,msg:"密码不对"});
  }else{
    db.users.push({nick,pwd,score:0});
  }
  saveDB(db);
  res.json({ok:true})
})

//获取全部用户
app.get('/api/users',(req,res)=>{
  res.json(readDB().users)
})

//修改用户积分
app.post('/api/user/score',(req,res)=>{
  const {nick,score} = req.body;
  const db = readDB();
  const u = db.users.find(x=>x.nick===nick);
  if(u) u.score = Number(score);
  saveDB(db);
  res.json({ok:true})
})

//获取任务列表
app.get('/api/tasks',(req,res)=>{
  res.json(readDB().tasks)
})

//新增/编辑任务
app.post('/api/tasks', upload.single('img'), (req,res)=>{
  const db = readDB();
  const {title,content,points,taskId,oldImg} = req.body;
  if(taskId){
    //编辑
    const idx = db.tasks.findIndex(t=>t.id===Number(taskId));
    if(idx>=0){
      let item = db.tasks[idx];
      item.title=title;
      item.content=content;
      item.points=Number(points);
      if(req.file){
        item.img = "/upload/"+req.file.filename;
      }else if(oldImg){
        item.img = oldImg;
      }
    }
  }else{
    //新建
    const newTask = {
      id: Date.now(),
      title,content,
      points:Number(points),
      time:new Date().toLocaleString(),
      img: req.file ? "/upload/"+req.file.filename : ""
    }
    db.tasks.push(newTask);
  }
  saveDB(db);
  res.json({ok:true})
})

//删除任务
app.delete('/api/tasks/:id',(req,res)=>{
  const id = Number(req.params.id);
  const db = readDB();
  db.tasks = db.tasks.filter(t=>t.id!==id);
  saveDB(db);
  res.json({ok:true})
})

//获取提交列表
app.get('/api/submits',(req,res)=>{
  res.json(readDB().submits)
})

//用户提交任务
app.post('/api/submit',upload.single('img'),(req,res)=>{
  const db = readDB();
  const {taskId,nick,taskTitle,points} = req.body;
  db.submits.push({
    taskId:Number(taskId),
    nick,taskTitle,points:Number(points),
    status:"pending",
    img:"/upload/"+req.file.filename
  })
  saveDB(db);
  res.json({ok:true})
})

//审核
app.post('/api/review',(req,res)=>{
  const {idx,pass} = req.body;
  const db = readDB();
  const sub = db.submits[idx];
  if(!sub) return res.json({ok:false});
  sub.status = pass ? "approved" : "rejected";
  if(pass){
    const user = db.users.find(u=>u.nick === sub.nick);
    if(user) user.score += sub.points;
  }
  saveDB(db);
  res.json({ok:true})
})

//首页
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`服务启动：http://localhost:${PORT}`);
});
