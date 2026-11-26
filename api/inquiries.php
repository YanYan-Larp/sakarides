<?php
require __DIR__.'/config.php';
$u = require_user();

if($_SERVER['REQUEST_METHOD']==='POST'){
  $b = body(); $pid = (int)($b['product_id']??0); $qty = trim($b['quantity']??'');
  if(!$pid || $qty==='') fail('Tell the farmer how much you need.');
  $p = db()->prepare('SELECT id,farmer_id,name FROM products WHERE id=?'); $p->execute([$pid]); $p = $p->fetch();
  if(!$p) fail('Product not found.', 404);
  if((int)$p['farmer_id']===(int)$u['id']) fail('You cannot send a request for your own product.');
  db()->prepare('INSERT INTO inquiries (buyer_id,farmer_id,product_id,quantity,note) VALUES (?,?,?,?,?)')
    ->execute([$u['id'],$p['farmer_id'],$pid,mb_substr($qty,0,60),mb_substr(trim($b['note']??''),0,1000)]);
  out(['ok'=>true], 201);
}

$col = $u['role']==='farmer' ? 'i.farmer_id' : 'i.buyer_id';
$s = db()->prepare("SELECT i.id,i.quantity,i.note,i.status,i.created_at,p.name AS product_name,b.full_name AS buyer_name,f.full_name AS farmer_name
  FROM inquiries i JOIN products p ON p.id=i.product_id JOIN users b ON b.id=i.buyer_id JOIN users f ON f.id=i.farmer_id
  WHERE $col=? ORDER BY i.created_at DESC LIMIT 100");
$s->execute([$u['id']]);
out(['inquiries'=>$s->fetchAll()]);
