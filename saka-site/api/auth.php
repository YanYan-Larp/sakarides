<?php
require __DIR__.'/config.php';
$action = $_GET['action'] ?? 'me';

if($action==='me') out(['user'=>me()]);

if($action==='logout'){ session_destroy(); out(['ok'=>true]); }

if($_SERVER['REQUEST_METHOD']!=='POST') fail('POST required', 405);
$b = body();

if($action==='register'){
  $name = trim($b['full_name']??''); $email = strtolower(trim($b['email']??'')); $pw = $b['password']??'';
  $role = ($b['role']??'')==='farmer' ? 'farmer' : 'buyer'; $brgy = trim($b['barangay']??'');
  if($name===''||!filter_var($email,FILTER_VALIDATE_EMAIL)) fail('Enter your name and a valid email.');
  if(strlen($pw)<8) fail('Password must be at least 8 characters.');
  $chk = db()->prepare('SELECT 1 FROM users WHERE email=?'); $chk->execute([$email]);
  if($chk->fetch()) fail('That email is already registered.', 409);
  db()->prepare('INSERT INTO users (full_name,email,password_hash,role,barangay) VALUES (?,?,?,?,?)')
     ->execute([mb_substr($name,0,120),$email,password_hash($pw,PASSWORD_DEFAULT),$role,mb_substr($brgy,0,80)]);
  $uid = (int)db()->lastInsertId();
  if($role==='farmer'){
    $farm = trim($b['farm_name']??'') ?: $name."'s Farm";
    db()->prepare('INSERT INTO farmer_profiles (user_id,full_name,farm_name,barangay) VALUES (?,?,?,?)')
       ->execute([$uid,$name,mb_substr($farm,0,150),mb_substr($brgy,0,80)]);
  }
  session_regenerate_id(true); $_SESSION['uid']=$uid; out(['user'=>me()]);
}

if($action==='login'){
  $s = db()->prepare('SELECT id,password_hash FROM users WHERE email=?'); $s->execute([strtolower(trim($b['email']??''))]);
  $u = $s->fetch();
  if(!$u || !password_verify($b['password']??'', $u['password_hash'])) fail('Incorrect email or password.', 401);
  session_regenerate_id(true); $_SESSION['uid']=(int)$u['id']; out(['user'=>me()]);
}
fail('Unknown action', 404);
