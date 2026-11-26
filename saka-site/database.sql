CREATE DATABASE IF NOT EXISTS saka CHARACTER SET utf8mb4;
USE saka;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('buyer','farmer','admin') NOT NULL DEFAULT 'buyer',
  barangay VARCHAR(80),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE farmer_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  farm_name VARCHAR(150) NOT NULL,
  barangay VARCHAR(80) NOT NULL,
  introduction TEXT,
  photo_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  farmer_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  search_text TEXT,
  price DECIMAL(10,2) NOT NULL,
  unit VARCHAR(40) NOT NULL,
  quantity VARCHAR(60),
  category ENUM('fruits','vegetables','rice_grains','root_crops','livestock_poultry','other') NOT NULL DEFAULT 'other',
  barangay VARCHAR(80),
  availability ENUM('available','limited','unavailable') NOT NULL DEFAULT 'available',
  status ENUM('published','hidden') NOT NULL DEFAULT 'published',
  image_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id INT NOT NULL,
  farmer_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity VARCHAR(60) NOT NULL,
  note TEXT,
  status ENUM('pending','responded','confirmed','completed','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Sample farmers (display only: they have no usable password; register a new account to log in)
INSERT INTO users (full_name,email,password_hash,role,barangay) VALUES
('Roberto Dela Cruz','roberto@example.com','!','farmer','Gabas'),
('Luz Villamor','luz@example.com','!','farmer','Pangasugan'),
('Rodolfo Abella','rodolfo@example.com','!','farmer','Kilim');
INSERT INTO farmer_profiles (user_id,full_name,farm_name,barangay,introduction) VALUES
(1,'Roberto Dela Cruz','Dela Cruz Family Farm','Gabas','Third-generation vegetable grower. Tomatoes, eggplant and pechay picked the morning you order.'),
(2,'Luz Villamor','Nanay Luz Garden','Pangasugan','Backyard greens, camote tops and native chicken eggs from the hills of Pangasugan.'),
(3,'Rodolfo Abella','Abella Rice & Root Crops','Kilim','Milled native rice, camote and gabi, sold by the kilo or by the sack.');
INSERT INTO products (farmer_id,name,description,search_text,price,unit,quantity,category,barangay,availability) VALUES
(1,'Native Tomatoes','Vine-ripened tomatoes, picked the same morning.','native tomatoes vegetables gabas',60,'per kilogram','40 kg','vegetables','Gabas','available'),
(1,'Eggplant (Talong)','Long purple eggplant, firm and glossy.','eggplant talong vegetables gabas',50,'per kilogram','30 kg','vegetables','Gabas','available'),
(2,'Camote Tops','Fresh camote tops for sinigang and ginataan.','camote tops vegetables pangasugan',20,'per bundle','50 bundles','vegetables','Pangasugan','available'),
(2,'Native Chicken Eggs','Free-range eggs from backyard chickens.','native chicken eggs livestock pangasugan',12,'per piece','4 trays','livestock_poultry','Pangasugan','limited'),
(3,'Native Rice','Locally milled rice from nearby paddies.','native rice grains kilim',2800,'per sack (50kg)','12 sacks','rice_grains','Kilim','available'),
(3,'Sweet Potato (Camote)','Orange-fleshed camote, freshly dug.','sweet potato camote root crops kilim',40,'per kilogram','70 kg','root_crops','Kilim','available'),
(1,'Lakatan Bananas','Sweet lakatan from backyard farms.','lakatan bananas fruits gabas',70,'per kilogram','60 kg','fruits','Gabas','limited');
