<?php
require __DIR__.'/config.php';
$id = (int)($_GET['id'] ?? 0);
$sql = "SELECT f.id,f.user_id,f.full_name,f.farm_name,f.barangay,f.introduction,f.photo_url,
        (SELECT COUNT(*) FROM products p WHERE p.farmer_id=f.user_id AND p.status='published') AS product_count
        FROM farmer_profiles f".($id?' WHERE f.id=?':'')." ORDER BY product_count DESC, f.created_at DESC LIMIT 100";
$s = db()->prepare($sql); $s->execute($id?[$id]:[]);
$rows = $s->fetchAll(); foreach($rows as &$r){ $r['product_count']=(int)$r['product_count']; }
out($rows);
