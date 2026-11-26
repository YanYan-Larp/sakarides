<?php
// Edit for your MySQL server.
const DB_HOST='localhost', DB_NAME='saka', DB_USER='root', DB_PASS='';

session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');

function db(): PDO {
  static $pdo;
  if(!$pdo) $pdo = new PDO('mysql:host='.DB_HOST.';dbname='.DB_NAME.';charset=utf8mb4', DB_USER, DB_PASS,
    [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
  return $pdo;
}
function out($data, int $code=200){ http_response_code($code); echo json_encode($data); exit; }
function fail(string $msg, int $code=400){ out(['error'=>$msg], $code); }
function body(): array { return json_decode(file_get_contents('php://input'), true) ?: []; }
function me(): ?array {
  if(empty($_SESSION['uid'])) return null;
  $s = db()->prepare('SELECT id,full_name,email,role,barangay FROM users WHERE id=?'); $s->execute([$_SESSION['uid']]);
  return $s->fetch() ?: null;
}
function require_user(): array { $u = me(); if(!$u) fail('Please log in first.', 401); return $u; }
set_exception_handler(function($e){ out(['error'=>'Server error. Check api/config.php and that database.sql was imported.'], 500); });
