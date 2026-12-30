const express=require("express"),fs=require("fs"),path=require("path"),multer=require("multer"),crypto=require("crypto");
const app=express(),PORT=process.env.PORT||3000,ADMIN=process.env.ADMIN_PASSWORD||"change-this-password";
const file=path.join(__dirname,"data","store.json"); app.use(express.json({limit:"3mb"}));app.use(express.static(path.join(__dirname,"public")));
const initial={settings:{storeName:"VORTEX",whatsapp:"",shipping:450,freeShippingOver:15000,whatsappEnabled:true},products:[{id:1,name:"Sculpt Form Sneakers",category:"Footwear",price:12900,oldPrice:15900,stock:8,description:"Everyday comfort with a bold silhouette.",image:"",images:[],tag:"FEATURED",active:true},{id:2,name:"Orbit Wireless Headphones",category:"Electronics",price:8900,oldPrice:0,stock:12,description:"Immersive sound, made for your everyday.",image:"",images:[],tag:"NEW",active:true},{id:3,name:"Studio Carry Bag",category:"Accessories",price:5900,oldPrice:0,stock:15,description:"A versatile carry essential.",image:"",images:[],tag:"",active:true}],orders:[],reviews:[],promos:[{code:"VORTEX10",type:"percent",value:10,min:3000,active:true}],messages:[],customers:[]};
function read(){try{return JSON.parse(fs.readFileSync(file))}catch{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(initial,null,2));return structuredClone(initial)}}
function save(d){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(d,null,2))}
if(!fs.existsSync(file))save(initial);
const auth=(req,res,next)=>req.headers["x-admin-password"]===ADMIN?next():res.status(401).json({error:"Admin password incorrect"});
// Customer passwords are stored as salted scrypt hashes, never as plain text.
const customerSessions=new Map();
function passwordHash(password,salt){return crypto.scryptSync(password,salt,64).toString("hex")}
function customerFrom(req){const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");const id=customerSessions.get(token);return id?read().customers.find(c=>c.id===id):null}
function customerAuth(req,res,next){const c=customerFrom(req);if(!c)return res.status(401).json({error:"Please sign in to your account."});req.customer=c;next()}
app.post("/api/customer/signup",(req,res)=>{
 const d=read(),b=req.body||{},name=String(b.name||"").trim(),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
 if(name.length<2||!/^\S+@\S+\.\S+$/.test(email)||password.length<8)return res.status(400).json({error:"Enter your name, a valid email, and a password with at least 8 characters."});
 if(d.customers.some(c=>c.email===email))return res.status(409).json({error:"An account with this email already exists."});
 const salt=crypto.randomBytes(16).toString("hex"),c={id:crypto.randomUUID(),name,email,salt,passwordHash:passwordHash(password,salt),phone:String(b.phone||""),createdAt:new Date().toISOString()};
 d.customers.push(c);save(d);const token=crypto.randomBytes(32).toString("hex");customerSessions.set(token,c.id);
 res.status(201).json({token,customer:{id:c.id,name:c.name,email:c.email,phone:c.phone}});
});
app.post("/api/customer/login",(req,res)=>{
 const d=read(),email=String(req.body.email||"").trim().toLowerCase(),password=String(req.body.password||""),c=d.customers.find(x=>x.email===email);
 if(!c||!c.salt||!c.passwordHash||!crypto.timingSafeEqual(Buffer.from(passwordHash(password,c.salt),"hex"),Buffer.from(c.passwordHash,"hex")))return res.status(401).json({error:"Email or password is incorrect."});
 const token=crypto.randomBytes(32).toString("hex");customerSessions.set(token,c.id);
 res.json({token,customer:{id:c.id,name:c.name,email:c.email,phone:c.phone||""}});
});
app.get("/api/customer/me",customerAuth,(req,res)=>res.json({customer:{id:req.customer.id,name:req.customer.name,email:req.customer.email,phone:req.customer.phone||""}}));
app.get("/api/customer/orders",customerAuth,(req,res)=>res.json(read().orders.filter(o=>o.customerId===req.customer.id)));
app.post("/api/customer/logout",(req,res)=>{const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");customerSessions.delete(token);res.json({ok:true})});
const storage=multer.diskStorage({destination:(r,f,cb)=>cb(null,path.join(__dirname,"public","uploads")),filename:(r,f,cb)=>cb(null,Date.now()+"-"+Math.random().toString(36).slice(2)+path.extname(f.originalname).toLowerCase())});
fs.mkdirSync(path.join(__dirname,"public","uploads"),{recursive:true});
const upload=multer({storage,limits:{fileSize:5*1024*1024},fileFilter:(r,f,cb)=>cb(null,/^image\/(jpeg|png|webp|gif)$/.test(f.mimetype))});
app.get("/api/store",(q,s)=>{const d=read();s.json({settings:d.settings,products:d.products.filter(p=>p.active!==false),promos:d.promos.filter(p=>p.active),reviews:d.reviews.filter(r=>r.approved)})});
app.post("/api/admin/login",(q,s)=>s.status(q.body.password===ADMIN?200:401).json({ok:q.body.password===ADMIN}));
app.get("/api/admin/data",auth,(q,s)=>s.json(read()));
app.post("/api/upload",auth,upload.array("photos",8),(q,s)=>s.json({files:q.files.map(f=>"/uploads/"+f.filename)}));
app.post("/api/products",auth,(q,s)=>{let d=read(),p={...q.body,id:Date.now(),price:+q.body.price,oldPrice:+q.body.oldPrice||0,stock:+q.body.stock||0,images:q.body.images||[],active:true};d.products.unshift(p);save(d);s.json(p)});
app.put("/api/products/:id",auth,(q,s)=>{let d=read(),p=d.products.find(x=>x.id==q.params.id);if(!p)return s.sendStatus(404);Object.assign(p,q.body,{id:p.id});save(d);s.json(p)});
app.delete("/api/products/:id",auth,(q,s)=>{let d=read();d.products=d.products.filter(x=>x.id!=q.params.id);save(d);s.json({ok:true})});
app.put("/api/settings",auth,(q,s)=>{let d=read();d.settings={...d.settings,...q.body};save(d);s.json(d.settings)});
app.post("/api/promos",auth,(q,s)=>{let d=read(),p={...q.body,code:String(q.body.code).toUpperCase(),id:Date.now(),value:+q.body.value,min:+q.body.min||0,active:true};d.promos.unshift(p);save(d);s.json(p)});
app.delete("/api/promos/:id",auth,(q,s)=>{let d=read();d.promos=d.promos.filter(x=>x.id!=q.params.id);save(d);s.json({ok:true})});
app.post("/api/orders",(q,s)=>{let d=read(),b=q.body;if(!b.name||!b.phone||!b.address||!Array.isArray(b.items)||!b.items.length)return s.status(400).json({error:"Complete your delivery details."});let items=[],subtotal=0;for(let x of b.items){let p=d.products.find(z=>z.id==x.id&&z.active!==false),qty=Math.max(1,+x.qty||1);if(!p||p.stock<qty)return s.status(400).json({error:"A product is unavailable or out of stock."});items.push({id:p.id,name:p.name,price:p.price,qty,image:p.image});subtotal+=p.price*qty}let promo=null,discount=0;if(b.promo){promo=d.promos.find(x=>x.code===String(b.promo).toUpperCase()&&x.active);if(!promo||subtotal<promo.min)return s.status(400).json({error:"Promo code is invalid or minimum order not reached."});discount=promo.type==="percent"?Math.round(subtotal*promo.value/100):Math.min(subtotal,promo.value)}let shipping=subtotal-discount>=(+d.settings.freeShippingOver||Infinity)?0:+d.settings.shipping||0;let o={id:"VX"+Date.now().toString().slice(-8),createdAt:new Date().toISOString(),name:b.name,phone:b.phone,address:b.address,email:b.email||"",items,subtotal,discount,shipping,total:subtotal-discount+shipping,status:"Order Placed",note:b.note||"",customerId:customerFrom(q)?.id||null};items.forEach(i=>d.products.find(p=>p.id===i.id).stock-=i.qty);d.orders.unshift(o);save(d);s.status(201).json({order:o,settings:d.settings})});
app.get("/api/orders/:id",(q,s)=>{let o=read().orders.find(x=>x.id.toLowerCase()===q.params.id.toLowerCase());o?s.json(o):s.status(404).json({error:"Order not found"})});
app.get("/api/admin/orders",auth,(q,s)=>s.json(read().orders));
app.patch("/api/orders/:id",auth,(q,s)=>{let d=read(),o=d.orders.find(x=>x.id===q.params.id);if(!o)return s.sendStatus(404);o.status=q.body.status;save(d);s.json(o)});
const reviewUpload=multer({storage,limits:{fileSize:5*1024*1024},fileFilter:(r,f,cb)=>cb(null,/^image\/(jpeg|png|webp|gif)$/.test(f.mimetype))});
app.post("/api/orders/:id/received",customerAuth,(q,s)=>{
 const d=read(),o=d.orders.find(x=>x.id===q.params.id&&x.customerId===q.customer.id);
 if(!o)return s.status(404).json({error:"Order not found in your account."});
 if(!["Shipped","Out for Delivery","Delivered"].includes(o.status))return s.status(400).json({error:"You can confirm receipt after the order has shipped."});
 o.customerReceived=true;o.receivedAt=new Date().toISOString();o.status="Delivered";save(d);s.json({ok:true,order:o});
});
app.post("/api/reviews",customerAuth,reviewUpload.single("photo"),(q,s)=>{
 const d=read(),b=q.body||{},o=d.orders.find(x=>x.id===b.orderId&&x.customerId===q.customer.id);
 if(!o||!o.customerReceived)return s.status(403).json({error:"Confirm that you received the order before reviewing."});
 const item=o.items.find(x=>x.id==b.productId);
 if(!item)return s.status(403).json({error:"This product is not part of the selected order."});
 if(d.reviews.some(r=>r.orderId===o.id&&r.productId==b.productId&&r.customerId===q.customer.id))return s.status(409).json({error:"You have already reviewed this product from this order."});
 if(!b.rating||!b.text)return s.status(400).json({error:"Please add a star rating and review text."});
 let r={id:Date.now(),orderId:o.id,customerId:q.customer.id,productId:+b.productId,name:q.customer.name,rating:Math.min(5,Math.max(1,+b.rating)),text:String(b.text).slice(0,1000),photo:q.file?"/uploads/"+q.file.filename:"",createdAt:new Date().toISOString(),approved:false};
 d.reviews.unshift(r);save(d);s.status(201).json({ok:true,message:"Review submitted for admin approval."});
});
app.get("/api/reviews/:id",(q,s)=>s.json(read().reviews.filter(r=>r.productId==q.params.id&&r.approved)));
app.get("/api/admin/reviews",auth,(q,s)=>s.json(read().reviews));
app.patch("/api/reviews/:id",auth,(q,s)=>{let d=read(),r=d.reviews.find(x=>x.id==q.params.id);if(!r)return s.sendStatus(404);r.approved=!!q.body.approved;save(d);s.json(r)});
app.post("/api/messages",(q,s)=>{let d=read(),m={...q.body,id:Date.now(),createdAt:new Date().toISOString(),status:"New"};d.messages.unshift(m);save(d);s.status(201).json({ok:true})});
app.get("/api/admin/messages",auth,(q,s)=>s.json(read().messages));
app.get("*",(q,s)=>s.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log("VORTEX Glass Store running at http://localhost:"+PORT));