<?php
$db   = new PDO('sqlite:database/e2e.sqlite');
$cnt  = $db->query('SELECT COUNT(*) FROM users')->fetchColumn();
echo "Users: {$cnt}\n";
$rows = $db->query('SELECT email, status FROM users LIMIT 10')->fetchAll(PDO::FETCH_ASSOC);
foreach ($rows as $r) echo "  {$r['email']} [{$r['status']}]\n";
