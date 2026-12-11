const corsHeaders = {
  "Access-Control-Allow-Origin": "https://parsaaminiiiiiii.github.io",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-key",
  "Access-Control-Max-Age": "86400"
};

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
});

const states = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"];

function parseProduct(row) {
  return { ...row, weights: typeof row.weights === "string" ? JSON.parse(row.weights) : row.weights, active: Boolean(row.active) };
}

function requireAdmin(request, env) {
  if (!env.ADMIN_API_KEY) return { response: json({ success: false, message: "کلید مدیریت روی سرور تنظیم نشده است." }, 503) };
  if (request.headers.get("x-admin-key") !== env.ADMIN_API_KEY) return { response: json({ success: false, message: "کلید مدیریت نامعتبر است." }, 401) };
  return { ok: true };
}

async function bodyJson(request) {
  try { return await request.json(); } catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

    try {
      if (request.method === "GET" && (path === "/" || path === "/api/health")) {
        try {
          await env.DB.prepare("SELECT 1").first();
          return json({ success: true, database: "connected", message: "Candy Shop API is running" });
        } catch {
          return json({ success: false, database: "disconnected" }, 503);
        }
      }

      if (request.method === "GET" && path === "/api/products") {
        const showAll = url.searchParams.get("all") === "1";
        if (showAll) {
          const auth = requireAdmin(request, env);
          if (!auth.ok) return auth.response;
        }
        const query = showAll
          ? "SELECT * FROM products ORDER BY created_at DESC"
          : "SELECT * FROM products WHERE active = 1 ORDER BY created_at ASC";
        const result = await env.DB.prepare(query).all();
        return json({ success: true, products: (result.results || []).map(parseProduct) });
      }

      if (request.method === "POST" && path === "/api/orders") {
        const b = await bodyJson(request);
        if (!b || !b.customerName || !b.customerPhone || !b.customerAddress || !b.deliveryDate || !b.deliveryTime || !Array.isArray(b.items) || !b.items.length) {
          return json({ success: false, message: "اطلاعات سفارش کامل نیست." }, 400);
        }
        const phone = String(b.customerPhone).replace(/[\s-]/g, "");
        if (!/^(09\d{9}|\+?98\d{10})$/.test(phone)) return json({ success: false, message: "شماره موبایل معتبر نیست." }, 400);

        const items = [];
        for (const requested of b.items) {
          const product = await env.DB.prepare("SELECT id,name,image,weights FROM products WHERE id = ? AND active = 1").bind(String(requested.productId || "")).first();
          if (!product) return json({ success: false, message: "یکی از محصولات سفارش دیگر موجود نیست." }, 400);
          const weights = typeof product.weights === "string" ? JSON.parse(product.weights) : product.weights;
          const weight = weights.find(item => item.label === requested.weight);
          const quantity = Number(requested.quantity);
          if (!weight || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return json({ success: false, message: "وزن یا تعداد یکی از محصولات نامعتبر است." }, 400);
          items.push({ productId: product.id, name: product.name, image: product.image, weight: weight.label, price: Number(weight.price), quantity });
        }

        const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const orderNumber = "CANDY-" + Date.now().toString(36).toUpperCase() + "-" + crypto.randomUUID().slice(0, 4).toUpperCase();
        const customerName = String(b.customerName).trim();
        const customerAddress = String(b.customerAddress).trim();
        const orderNote = String(b.orderNote || "");
        await env.DB.batch([
          env.DB.prepare("INSERT INTO orders (order_number,customer_name,customer_phone,customer_address,delivery_date,delivery_time,order_note,items,total,status) VALUES (?,?,?,?,?,?,?,?,?,'pending')")
            .bind(orderNumber, customerName, phone, customerAddress, String(b.deliveryDate), String(b.deliveryTime), orderNote, JSON.stringify(items), total),
          env.DB.prepare("INSERT INTO customers (name,phone,address,last_order_at) VALUES (?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(phone) DO UPDATE SET name=excluded.name,address=excluded.address,last_order_at=CURRENT_TIMESTAMP")
            .bind(customerName, phone, customerAddress)
        ]);
        return json({ success: true, message: "سفارش ثبت شد", order: { orderNumber, total, items, status: "pending", customerName, customerPhone: phone, customerAddress } }, 201);
      }

      if (request.method === "GET" && path === "/api/orders") {
        const auth = requireAdmin(request, env);
        if (!auth.ok) return auth.response;
        const result = await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
        const orders = (result.results || []).map(row => ({ ...row, items: typeof row.items === "string" ? JSON.parse(row.items) : row.items }));
        return json({ success: true, orders });
      }

      const statusMatch = path.match(/^\/api\/orders\/(\d+)\/status$/);
      if (request.method === "PATCH" && statusMatch) {
        const auth = requireAdmin(request, env);
        if (!auth.ok) return auth.response;
        const b = await bodyJson(request);
        if (!b || !states.includes(b.status)) return json({ success: false, message: "وضعیت نامعتبر است." }, 400);
        const result = await env.DB.prepare("UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(b.status, Number(statusMatch[1])).run();
        if (!result.meta.changes) return json({ success: false, message: "سفارش پیدا نشد." }, 404);
        return json({ success: true });
      }

      if (request.method === "POST" && path === "/api/products") {
        const auth = requireAdmin(request, env);
        if (!auth.ok) return auth.response;
        const p = await bodyJson(request);
        if (!p || !p.name || !p.category || !Array.isArray(p.weights) || !p.weights.length) return json({ success: false, message: "نام، دسته‌بندی و حداقل یک قیمت لازم است." }, 400);
        const id = String(p.id || ("product-" + crypto.randomUUID().slice(0, 12)));
        const weights = p.weights.map(w => ({ label: String(w.label), price: Number(w.price) }));
        if (weights.some(w => !w.label || !Number.isFinite(w.price) || w.price < 0)) return json({ success: false, message: "وزن یا قیمت نامعتبر است." }, 400);
        await env.DB.prepare("INSERT INTO products (id,name,category,description,badge,rating,image,weights,active) VALUES (?,?,?,?,?,?,?,?,?)")
          .bind(id, String(p.name), String(p.category), String(p.description || ""), String(p.badge || "تازه"), Number(p.rating || 5), String(p.image || ""), JSON.stringify(weights), p.active === false ? 0 : 1).run();
        return json({ success: true, id }, 201);
      }

      const productMatch = path.match(/^\/api\/products\/([^/]+)$/);
      if (request.method === "PUT" && productMatch) {
        const auth = requireAdmin(request, env);
        if (!auth.ok) return auth.response;
        const p = await bodyJson(request);
        if (!p || !p.name || !p.category || !Array.isArray(p.weights) || !p.weights.length) return json({ success: false, message: "اطلاعات محصول کامل نیست." }, 400);
        const weights = p.weights.map(w => ({ label: String(w.label), price: Number(w.price) }));
        if (weights.some(w => !w.label || !Number.isFinite(w.price) || w.price < 0)) return json({ success: false, message: "وزن یا قیمت نامعتبر است." }, 400);
        const result = await env.DB.prepare("UPDATE products SET name=?,category=?,description=?,badge=?,rating=?,image=?,weights=?,active=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
          .bind(String(p.name), String(p.category), String(p.description || ""), String(p.badge || "تازه"), Number(p.rating || 5), String(p.image || ""), JSON.stringify(weights), p.active === false ? 0 : 1, decodeURIComponent(productMatch[1])).run();
        if (!result.meta.changes) return json({ success: false, message: "محصول پیدا نشد." }, 404);
        return json({ success: true });
      }

      if (request.method === "DELETE" && productMatch) {
        const auth = requireAdmin(request, env);
        if (!auth.ok) return auth.response;
        const result = await env.DB.prepare("UPDATE products SET active=0,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(decodeURIComponent(productMatch[1])).run();
        if (!result.meta.changes) return json({ success: false, message: "محصول پیدا نشد." }, 404);
        return json({ success: true });
      }

      if (request.method === "GET" && path === "/api/customers") {
        const auth = requireAdmin(request, env);
        if (!auth.ok) return auth.response;
        const result = await env.DB.prepare("SELECT * FROM customers ORDER BY last_order_at DESC").all();
        return json({ success: true, customers: result.results || [] });
      }

      return json({ success: false, message: "مسیر پیدا نشد." }, 404);
    } catch (error) {
      console.error("Candy Shop API error:", error);
      return json({ success: false, message: "خطای سرور رخ داد. دوباره تلاش کن." }, 500);
    }
  }
};
