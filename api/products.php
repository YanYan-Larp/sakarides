<?php
require __DIR__.'/config.php';
$method = $_SERVER['REQUEST_METHOD'];

if($method==='GET'){
  $w = ["p.status='published'"]; $a = [];
  if(!empty($_GET['id']))        { $w[]='p.id=?';        $a[]=(int)$_GET['id']; }
  if(!empty($_GET['category']))  { $w[]='p.category=?';  $a[]=$_GET['category']; }
  if(!empty($_GET['barangay']))  { $w[]='p.barangay=?';  $a[]=$_GET['barangay']; }
  if(!empty($_GET['farmer_id'])) { $w[]='p.farmer_id=?'; $a[]=(int)$_GET['farmer_id']; }
  if(!empty($_GET['q']))         { $w[]='p.search_text LIKE ?'; $a[]='%'.mb_strtolower($_GET['q']).'%'; }
  $order = ['price_asc'=>'p.price ASC','price_desc'=>'p.price DESC'][$_GET['sort']??''] ?? 'p.created_at DESC';
  $limit = min(200, max(1, (int)($_GET['limit'] ?? 100)));
  $s = db()->prepare("SELECT p.id,p.farmer_id,p.name,p.description,p.price,p.unit,p.quantity,p.category,p.barangay,p.availability,p.image_url,
      f.id AS farmer_profile_id,f.full_name AS farmer_name,f.farm_name
    FROM products p LEFT JOIN farmer_profiles f ON f.user_id=p.farmer_id
    WHERE ".implode(' AND ',$w)." ORDER BY $order LIMIT $limit");
  $s->execute($a);
  $rows = $s->fetchAll(); foreach($rows as &$r){ $r['price']=(float)$r['price']; }
  out($rows);
}

$u = require_user();
if($u['role']!=='farmer' && $u['role']!=='admin') fail('Only farmer accounts can manage products.', 403);

if($method==='POST'){
  $b = body(); $name = trim($b['name']??'');
  $cats = ['fruits','vegetables','rice_grains','root_crops','livestock_poultry','other'];
  $cat = in_array($b['category']??'',$cats,true) ? $b['category'] : 'other';
  $price = (float)($b['price']??-1);
  if($name===''||$price<0) fail('Product name and a valid price are required.');
  $av = in_array($b['availability']??'',['available','limited','unavailable'],true) ? $b['availability'] : 'available';
  $img = filter_var($b['image_url']??'',FILTER_VALIDATE_URL) ? $b['image_url'] : null;
  $brgy = trim($b['barangay']??''); $desc = trim($b['description']??'');
  db()->prepare('INSERT INTO products (farmer_id,name,description,search_text,price,unit,quantity,category,barangay,availability,image_url) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([$u['id'],mb_substr($name,0,150),mb_substr($desc,0,2000),mb_strtolower("$name $desc $brgy $cat"),$price,
      mb_substr($b['unit']??'per kilogram',0,40),mb_substr($b['quantity']??'',0,60),$cat,mb_substr($brgy,0,80),$av,$img]);
  out(['id'=>(int)db()->lastInsertId()], 201);
}

if($method==='DELETE'){
  $id = (int)($_GET['id']??0);
  $s = db()->prepare('DELETE FROM products WHERE id=? AND (farmer_id=? OR ?="admin")'); $s->execute([$id,$u['id'],$u['role']]);
  out(['deleted'=>$s->rowCount()]);
}
fail('Method not allowed', 405);
