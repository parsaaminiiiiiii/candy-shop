require("dotenv").config();
const express=require("express");
const cors=require("cors");
const mysql=require("mysql2/promise");
const crypto=require("crypto");

const app=express();
const PORT=process.env.PORT||5000;
const allowedOrigins=(process.env.CORS_ORIGINS||"http://localhost:5173,http://127.0.0.1:5173,https://parsaaminiiiiiii.github.io").split(",").map(x=>x.trim()).filter(Boolean);
app.use(cors({origin:(origin,cb)=>!origin||allowedOrigins.includes(origin)?cb(null,true):cb(new Error("Origin is not allowed by CORS"))}));
app.use(express.json({limit:"1mb"}));

const pool=mysql.createPool(process.env.DATABASE_URL?{
  uri:process.env.DATABASE_URL, waitForConnections:true, connectionLimit:10,
  ssl:process.env.MYSQL_SSL==="true"?{rejectUnauthorized:true}:undefined
}:{
  host:process.env.MYSQL_HOST||"127.0.0.1",port:Number(process.env.MYSQL_PORT||3306),
  user:process.env.MYSQL_USER||"root",password:process.env.MYSQL_PASSWORD||"",
  database:process.env.MYSQL_DATABASE||"candy_shop",waitForConnections:true,
  connectionLimit:10, ssl:process.env.MYSQL_SSL==="true"?{rejectUnauthorized:true}:undefined
});
const states=["pending","confirmed","preparing","ready","delivered","cancelled"];
function requireAdmin(req,res,next){
  const expected=process.env.ADMIN_API_KEY;
  if(!expected)return res.status(503).json({success:false,message:"کلید مدیریت روی سرور تنظیم نشده است."});
  if(req.get("x-admin-key")!==expected)return res.status(401).json({success:false,message:"کلید مدیریت نامعتبر است."});
  next();
}
const seed=[
["choco","کیک شکلاتی ویژه","کیک","لایه‌های لطیف شکلاتی با گاناش دست‌ساز و خامه ابریشمی.","پرفروش",4.9,"/candy-shop/images/choco.svg",[["۵۰۰ گرم",480000],["۱ کیلو",850000],["۱.۵ کیلو",1190000],["۲ کیلو",1550000]]],
["berry","کیک توت‌فرنگی","کیک","کیک وانیلی سبک با توت‌فرنگی تازه و کرم لطیف.","محبوب",4.8,"/candy-shop/images/berry.svg",[["۵۰۰ گرم",430000],["۱ کیلو",790000],["۱.۵ کیلو",1090000]]],
["cheese","چیزکیک نیویورکی","دسر","بافت خامه‌ای و پایه بیسکویتی کره‌ای.","ویژه",4.9,"/candy-shop/images/cheese.svg",[["۵۰۰ گرم",350000],["۱ کیلو",620000],["۱.۵ کیلو",890000]]],
["macaron","ماکارون فرانسوی","شیرینی","پوسته ظریف و مغز لطیف؛ انتخابی رنگارنگ برای پذیرایی.","تازه",4.7,"/candy-shop/images/macaron.svg",[["۲۵۰ گرم",260000],["۵۰۰ گرم",480000],["۱ کیلو",890000]]],
["cupcake","کاپ‌کیک وانیلی","کاپ‌کیک","کاپ‌کیک تازه با کرم وانیلی و تزئین دست‌ساز.","جدید",4.8,"/candy-shop/images/cupcake.svg",[["۶ عدد",220000],["۱۲ عدد",390000],["۲۴ عدد",720000]]],
["cookie","کوکی شکلاتی","شیرینی","کوکی تازه با تکه‌های شکلات تلخ و لبه‌های ترد.","محبوب",4.9,"/candy-shop/images/cookie.svg",[["۲۵۰ گرم",160000],["۵۰۰ گرم",290000],["۱ کیلو",540000]]]
];
const parseProduct=row=>({...row,weights:typeof row.weights==="string"?JSON.parse(row.weights):row.weights,active:Boolean(row.active)});
async function initDb(){
 await pool.query(`CREATE TABLE IF NOT EXISTS products(
 id VARCHAR(64) PRIMARY KEY,name VARCHAR(190) NOT NULL,category VARCHAR(100) NOT NULL,
 description TEXT,badge VARCHAR(80),rating DECIMAL(2,1) DEFAULT 5,image TEXT,
 weights JSON NOT NULL,active TINYINT(1) NOT NULL DEFAULT 1,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
 await pool.query(`CREATE TABLE IF NOT EXISTS customers(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,name VARCHAR(190) NOT NULL,phone VARCHAR(30) NOT NULL UNIQUE,
 address TEXT,last_order_at DATETIME,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
 await pool.query(`CREATE TABLE IF NOT EXISTS orders(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,order_number VARCHAR(50) NOT NULL UNIQUE,
 customer_name VARCHAR(190) NOT NULL,customer_phone VARCHAR(30) NOT NULL,customer_address TEXT NOT NULL,
 delivery_date VARCHAR(30) NOT NULL,delivery_time VARCHAR(40) NOT NULL,order_note TEXT,
 items JSON NOT NULL,total BIGINT NOT NULL,status VARCHAR(30) NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_orders_created(created_at),INDEX idx_orders_phone(customer_phone)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
 const [rows]=await pool.query("SELECT COUNT(*) AS n FROM products");
 if(Number(rows[0].n)===0){
  for(const p of seed)await pool.query("INSERT INTO products(id,name,category,description,badge,rating,image,weights,active) VALUES(?,?,?,?,?,?,?,?,1)",[p[0],p[1],p[2],p[3],p[4],p[5],p[6],JSON.stringify(p[7].map(([label,price])=>({label,price})))]);
 }
}
app.get("/",(req,res)=>res.json({success:true,message:"Candy Shop API is running"}));
app.get("/api/health",async(req,res)=>{try{await pool.query("SELECT 1");res.json({success:true,database:"connected"})}catch(e){res.status(503).json({success:false,database:"disconnected"})}});
app.get("/api/products",async(req,res)=>{try{const [rows]=await pool.query("SELECT * FROM products WHERE active=1 ORDER BY created_at ASC");res.json({success:true,products:rows.map(parseProduct)})}catch(e){console.error(e);res.status(500).json({success:false,message:"دریافت محصولات ناموفق بود"})}});
app.post("/api/orders",async(req,res)=>{
 const b=req.body;
 if(!b.customerName||!b.customerPhone||!b.customerAddress||!b.deliveryDate||!b.deliveryTime||!Array.isArray(b.items)||!b.items.length)return res.status(400).json({success:false,message:"اطلاعات سفارش کامل نیست."});
 const phone=String(b.customerPhone).replace(/[\s-]/g,"");
 if(!/^(09\d{9}|\+?98\d{10})$/.test(phone))return res.status(400).json({success:false,message:"شماره موبایل معتبر نیست."});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const items=[];
  for(const requested of b.items){
   const [rows]=await conn.query("SELECT id,name,image,weights FROM products WHERE id=? AND active=1",[String(requested.productId||"")]);
   if(!rows.length)throw new Error("یکی از محصولات سفارش دیگر موجود نیست.");
   const p=rows[0],weights=typeof p.weights==="string"?JSON.parse(p.weights):p.weights;
   const w=weights.find(x=>x.label===requested.weight);
   const qty=Number(requested.quantity);
   if(!w||!Number.isInteger(qty)||qty<1||qty>99)throw new Error("وزن یا تعداد یکی از محصولات نامعتبر است.");
   items.push({productId:p.id,name:p.name,image:p.image,weight:w.label,price:Number(w.price),quantity:qty});
  }
  const total=items.reduce((sum,x)=>sum+x.price*x.quantity,0);
  const orderNumber="CANDY-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomBytes(2).toString("hex").toUpperCase();
  const [result]=await conn.query("INSERT INTO orders(order_number,customer_name,customer_phone,customer_address,delivery_date,delivery_time,order_note,items,total,status) VALUES(?,?,?,?,?,?,?,?,?,'pending')",
   [orderNumber,String(b.customerName).trim(),phone,String(b.customerAddress).trim(),b.deliveryDate,b.deliveryTime,String(b.orderNote||""),JSON.stringify(items),total]);
  await conn.query("INSERT INTO customers(name,phone,address,last_order_at) VALUES(?,?,?,NOW()) ON DUPLICATE KEY UPDATE name=VALUES(name),address=VALUES(address),last_order_at=NOW()",
   [String(b.customerName).trim(),phone,String(b.customerAddress).trim()]);
  await conn.commit();
  res.status(201).json({success:true,message:"سفارش ثبت شد",order:{id:result.insertId,orderNumber,total,items,status:"pending"}});
 }catch(e){await conn.rollback();res.status(400).json({success:false,message:e.message||"ذخیره سفارش ناموفق بود."})}finally{conn.release()}
});
app.get("/api/orders",requireAdmin,async(req,res)=>{try{const [rows]=await pool.query("SELECT * FROM orders ORDER BY created_at DESC");res.json({success:true,orders:rows.map(x=>({...x,items:typeof x.items==="string"?JSON.parse(x.items):x.items}))})}catch(e){res.status(500).json({success:false,message:"دریافت سفارش‌ها ناموفق بود"})}});
app.patch("/api/orders/:id/status",requireAdmin,async(req,res)=>{if(!states.includes(req.body.status))return res.status(400).json({success:false,message:"وضعیت نامعتبر است"});try{const [r]=await pool.query("UPDATE orders SET status=? WHERE id=?",[req.body.status,req.params.id]);if(!r.affectedRows)return res.status(404).json({success:false,message:"سفارش پیدا نشد"});res.json({success:true})}catch(e){res.status(400).json({success:false,message:"تغییر وضعیت ناموفق بود"})}});
app.post("/api/products",requireAdmin,async(req,res)=>{const p=req.body;if(!p.name||!p.category||!Array.isArray(p.weights)||!p.weights.length)return res.status(400).json({success:false,message:"نام، دسته‌بندی و حداقل یک قیمت لازم است."});try{const id=String(p.id||("product-"+crypto.randomBytes(6).toString("hex")));await pool.query("INSERT INTO products(id,name,category,description,badge,rating,image,weights,active) VALUES(?,?,?,?,?,?,?,?,?)",[id,p.name,p.category,p.description||"",p.badge||"تازه",Number(p.rating||5),p.image||"",JSON.stringify(p.weights.map(w=>({label:String(w.label),price:Number(w.price)}))),p.active===false?0:1]);res.status(201).json({success:true})}catch(e){res.status(400).json({success:false,message:"ثبت محصول ناموفق بود؛ شناسه تکراری یا اطلاعات نامعتبر است."})}});
app.put("/api/products/:id",requireAdmin,async(req,res)=>{const p=req.body;if(!p.name||!p.category||!Array.isArray(p.weights)||!p.weights.length)return res.status(400).json({success:false,message:"اطلاعات محصول کامل نیست."});try{const [r]=await pool.query("UPDATE products SET name=?,category=?,description=?,badge=?,rating=?,image=?,weights=?,active=? WHERE id=?",[p.name,p.category,p.description||"",p.badge||"تازه",Number(p.rating||5),p.image||"",JSON.stringify(p.weights.map(w=>({label:String(w.label),price:Number(w.price)}))),p.active===false?0:1,req.params.id]);if(!r.affectedRows)return res.status(404).json({success:false,message:"محصول پیدا نشد"});res.json({success:true})}catch(e){res.status(400).json({success:false,message:"ویرایش محصول ناموفق بود."})}});
app.delete("/api/products/:id",requireAdmin,async(req,res)=>{try{const [r]=await pool.query("UPDATE products SET active=0 WHERE id=?",[req.params.id]);if(!r.affectedRows)return res.status(404).json({success:false,message:"محصول پیدا نشد"});res.json({success:true})}catch(e){res.status(500).json({success:false,message:"حذف محصول ناموفق بود"})}});
app.get("/api/customers",requireAdmin,async(req,res)=>{try{const [rows]=await pool.query("SELECT * FROM customers ORDER BY last_order_at DESC");res.json({success:true,customers:rows})}catch(e){res.status(500).json({success:false,message:"دریافت مشتریان ناموفق بود"})}});
initDb().then(()=>app.listen(PORT,()=>console.log("Candy Shop API listening on "+PORT))).catch(e=>{console.error("MySQL initialization failed:",e.message);process.exit(1)});
