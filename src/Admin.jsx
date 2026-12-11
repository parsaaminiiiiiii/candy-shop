import{useEffect,useState}from"react";
import{ArrowRight,RefreshCw,ShoppingBag,Package,Clock3,LockKeyhole,Plus,Edit3,Trash2,MessageCircle,Save,X}from"lucide-react";
const API=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000/api":"")).replace(/\/$/,"");
const money=n=>new Intl.NumberFormat("fa-IR").format(n||0)+" تومان";
const states=[["pending","در انتظار بررسی"],["confirmed","تأیید شده"],["preparing","در حال آماده‌سازی"],["ready","آماده تحویل"],["delivered","تحویل شده"],["cancelled","لغو شده"]];
const blank={name:"",category:"کیک",description:"",badge:"تازه",rating:"5",image:"",weightsText:'[{"label":"۵۰۰ گرم","price":250000}]',active:true};
const localImage=p=>{const n=(p.name||"").toLowerCase();if(n.includes("شکلاتی"))return "/candy-shop/images/choco.svg";if(n.includes("توت‌فرنگی")||n.includes("توت فرنگی"))return "/candy-shop/images/berry.svg";if(n.includes("چیزکیک"))return "/candy-shop/images/cheese.svg";if(n.includes("ماکارون"))return "/candy-shop/images/macaron.svg";if(n.includes("کاپ"))return "/candy-shop/images/cupcake.svg";if(n.includes("کوکی"))return "/candy-shop/images/cookie.svg";return "/candy-shop/images/choco.svg"};
const waPhone=value=>String(value||"").replace(/\D/g,"").replace(/^0/,"98");
export default function Admin(){
 const[orders,setOrders]=useState([]),[products,setProducts]=useState([]),[tab,setTab]=useState("orders"),[error,setError]=useState(""),[key,setKey]=useState(()=>sessionStorage.getItem("babyCakeryAdminKey")||""),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false),[editor,setEditor]=useState(null),[saving,setSaving]=useState(false);
 const headers=()=>({"Content-Type":"application/json","x-admin-key":key});
 async function load(){
  if(!API){setError("آدرس بک‌اند آنلاین تنظیم نشده است. مقدار VITE_API_URL را در تنظیمات GitHub قرار بده.");setConnected(false);return}
  setError("");setBusy(true);
  try{const[a,b]=await Promise.all([fetch(API+"/orders",{headers:headers()}),fetch(API+"/products?all=1",{headers:headers()})]);if(a.status===401||a.status===503)throw Error("کلید مدیریت اشتباه است یا روی سرور تنظیم نشده.");if(!a.ok||!b.ok)throw Error("ارتباط با سرور برقرار نشد.");const x=await a.json(),y=await b.json();setOrders(x.orders||[]);setProducts(y.products||[]);setConnected(true);sessionStorage.setItem("babyCakeryAdminKey",key)}
  catch(e){setConnected(false);setError(e.message||"اتصال به بک‌اند برقرار نیست.")}finally{setBusy(false)}
 }
 useEffect(()=>{if(key)load()},[]);
 async function status(id,value){try{const r=await fetch(API+"/orders/"+id+"/status",{method:"PATCH",headers:headers(),body:JSON.stringify({status:value})});if(!r.ok)throw Error("تغییر وضعیت انجام نشد.");await load()}catch(e){setError(e.message)}}
 function editProduct(p){setEditor({...p,weightsText:JSON.stringify(p.weights||[],null,2)})}
 async function saveProduct(e){
  e.preventDefault();setSaving(true);setError("");
  try{const weights=JSON.parse(editor.weightsText);if(!Array.isArray(weights)||!weights.length||weights.some(w=>!w.label||!Number.isFinite(Number(w.price))||Number(w.price)<0))throw Error("قیمت‌ها باید آرایه‌ای از وزن و قیمت معتبر باشند.");
   const payload={...editor,weights:weights.map(w=>({label:String(w.label),price:Number(w.price)})),rating:Number(editor.rating||5)};
   const editing=Boolean(editor.id||editor._id);const url=API+"/products"+(editing?"/"+(editor.id||editor._id):"");
   const r=await fetch(url,{method:editing?"PUT":"POST",headers:headers(),body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw Error(d.message||"ذخیره محصول ناموفق بود.");setEditor(null);await load();
  }catch(e){setError(e.message||"اطلاعات محصول نامعتبر است.")}finally{setSaving(false)}
 }
 async function removeProduct(p){if(!window.confirm("این محصول از فروشگاه پنهان شود؟"))return;try{const r=await fetch(API+"/products/"+(p.id||p._id),{method:"DELETE",headers:headers()});if(!r.ok)throw Error("حذف محصول انجام نشد.");await load()}catch(e){setError(e.message)}}
 function orderMessage(o){return encodeURIComponent("سلام، درباره سفارش "+o.orderNumber+" با شما هماهنگ می‌کنم.")}
 return <div className="admin-page"><header className="admin-header"><a href="/candy-shop/"><ArrowRight/> بازگشت به فروشگاه</a><b>Baby Cakery | مدیریت</b><button onClick={load} disabled={busy}><RefreshCw/> بروزرسانی</button></header>
 <main className="admin-content"><span className="eyebrow">داشبورد فروشگاه</span><h1>پنل مدیریت</h1><p>سفارش‌ها، وضعیت پرداخت و محصولات فروشگاه را مدیریت کن.</p>
 <form className="admin-key" onSubmit={e=>{e.preventDefault();sessionStorage.setItem("babyCakeryAdminKey",key);load()}}><LockKeyhole/><input type="password" value={key} onChange={e=>setKey(e.target.value)} placeholder="کلید مدیریت سرور" aria-label="کلید مدیریت"/><button type="submit" disabled={!key||busy}>اتصال</button></form>
 {error&&<div className="error">{error}</div>}
 {connected&&<><div className="admin-stats"><div><ShoppingBag/> کل سفارش‌ها <b>{orders.length}</b></div><div><Package/> محصولات <b>{products.length}</b></div><div><Clock3/> در انتظار بررسی <b>{orders.filter(x=>x.status==="pending").length}</b></div></div>
 <div className="tabs"><button className={tab==="orders"?"active":""} onClick={()=>setTab("orders")}>سفارش‌ها</button><button className={tab==="products"?"active":""} onClick={()=>setTab("products")}>محصولات</button></div>
 {tab==="orders"?(orders.length?orders.map(o=><article className="order" key={o.id||o._id}><div className="order-top"><b>{o.order_number||o.orderNumber}</b><strong>{money(o.total)}</strong></div><p>{o.customer_name||o.customerName} | {o.customer_phone||o.customerPhone}</p><p>{o.customer_address||o.customerAddress}</p><p>تحویل: {o.delivery_date||o.deliveryDate} ـ {o.delivery_time||o.deliveryTime}</p>{(o.order_note||o.orderNote)&&<p>توضیحات: {o.order_note||o.orderNote}</p>}<div className="order-items">{(typeof o.items==="string"?JSON.parse(o.items):o.items||[]).map((i,n)=><span key={n}>{i.name} ـ {i.weight} × {i.quantity}</span>)}</div><div className="status-row">وضعیت سفارش <select value={o.status} onChange={e=>status(o.id||o._id,e.target.value)}>{states.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></div><div className="order-actions"><a target="_blank" rel="noreferrer" href={"https://wa.me/"+waPhone(o.customer_phone||o.customerPhone)+"?text="+orderMessage(o)}><MessageCircle/> پیام به مشتری در واتساپ</a></div></article>):<div className="empty">هنوز سفارشی ثبت نشده است.</div>):<><div className="product-toolbar"><button className="btn" onClick={()=>setEditor({...blank})}><Plus/> افزودن محصول جدید</button></div>{products.map(p=><div className="admin-product" key={p.id||p._id}><img src={p.image||localImage(p)} alt={p.name}/><b>{p.name}</b><span>{p.category}</span><button onClick={()=>editProduct(p)} aria-label="ویرایش"><Edit3/></button><button onClick={()=>removeProduct(p)} aria-label="حذف"><Trash2/></button></div>)}</>}
 </>}
 </main>
 {editor&&<div className="overlay center"><form className="modal product-editor" onSubmit={saveProduct}><div className="modal-head"><div><span className="eyebrow">مدیریت ویترین</span><h3>{editor.id||editor._id?"ویرایش محصول":"محصول جدید"}</h3></div><button type="button" className="close" onClick={()=>setEditor(null)}><X/></button></div><div className="fields"><label>نام محصول<input required value={editor.name||""} onChange={e=>setEditor({...editor,name:e.target.value})}/></label><label>دسته‌بندی<input required value={editor.category||""} onChange={e=>setEditor({...editor,category:e.target.value})}/></label><label className="wide">توضیحات<input value={editor.description||""} onChange={e=>setEditor({...editor,description:e.target.value})}/></label><label className="wide">آدرس تصویر<input value={editor.image||""} onChange={e=>setEditor({...editor,image:e.target.value})} placeholder="/candy-shop/images/product.svg"/></label><label className="wide">وزن‌ها و قیمت‌ها (JSON)<textarea required rows="6" value={editor.weightsText||""} onChange={e=>setEditor({...editor,weightsText:e.target.value})}/></label></div><button className="btn full" disabled={saving}>{saving?"در حال ذخیره...":<><Save/> ذخیره محصول</>}</button></form></div>}
 </div>
}
