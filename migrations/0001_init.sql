CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  badge TEXT,
  rating REAL DEFAULT 5,
  image TEXT,
  weights TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  address TEXT,
  last_order_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  delivery_date TEXT NOT NULL,
  delivery_time TEXT NOT NULL,
  order_note TEXT,
  items TEXT NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);

INSERT OR IGNORE INTO products (id,name,category,description,badge,rating,image,weights,active) VALUES
('choco','کیک شکلاتی ویژه','کیک','لایه‌های لطیف شکلاتی با گاناش دست‌ساز و خامه ابریشمی.','پرفروش',4.9,'/candy-shop/images/choco.svg','[{"label":"۵۰۰ گرم","price":480000},{"label":"۱ کیلو","price":850000},{"label":"۱.۵ کیلو","price":1190000},{"label":"۲ کیلو","price":1550000}]',1),
('berry','کیک توت‌فرنگی','کیک','کیک وانیلی سبک با توت‌فرنگی تازه و کرم لطیف.','محبوب',4.8,'/candy-shop/images/berry.svg','[{"label":"۵۰۰ گرم","price":430000},{"label":"۱ کیلو","price":790000},{"label":"۱.۵ کیلو","price":1090000}]',1),
('cheese','چیزکیک نیویورکی','دسر','بافت خامه‌ای و پایه بیسکویتی کره‌ای.','ویژه',4.9,'/candy-shop/images/cheese.svg','[{"label":"۵۰۰ گرم","price":350000},{"label":"۱ کیلو","price":620000},{"label":"۱.۵ کیلو","price":890000}]',1),
('macaron','ماکارون فرانسوی','شیرینی','پوسته ظریف و مغز لطیف؛ انتخابی رنگارنگ برای پذیرایی.','تازه',4.7,'/candy-shop/images/macaron.svg','[{"label":"۲۵۰ گرم","price":260000},{"label":"۵۰۰ گرم","price":480000},{"label":"۱ کیلو","price":890000}]',1),
('cupcake','کاپ‌کیک وانیلی','کاپ‌کیک','کاپ‌کیک تازه با کرم وانیلی و تزئین دست‌ساز.','جدید',4.8,'/candy-shop/images/cupcake.svg','[{"label":"۶ عدد","price":220000},{"label":"۱۲ عدد","price":390000},{"label":"۲۴ عدد","price":720000}]',1),
('cookie','کوکی شکلاتی','شیرینی','کوکی تازه با تکه‌های شکلات تلخ و لبه‌های ترد.','محبوب',4.9,'/candy-shop/images/cookie.svg','[{"label":"۲۵۰ گرم","price":160000},{"label":"۵۰۰ گرم","price":290000},{"label":"۱ کیلو","price":540000}]',1);
