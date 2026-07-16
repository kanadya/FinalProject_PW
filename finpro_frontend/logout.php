<?php
// c:\xampp\htdocs\finpro_frontend\logout.php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// 1. Unset and destroy the session
session_unset();
session_destroy();

// 2. Prevent page caching
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Cache-Control: post-check=0, pre-check=0", false);
header("Pragma: no-cache");

// 3. Retrieve target role redirect
$role = isset($_GET['role']) ? $_GET['role'] : '';
$redirect_map = [
    'pasien' => 'login_pasien.php',
    'dokter' => 'login_dokter.php',
    'staff' => 'login_staff.php'
];

$target_page = isset($redirect_map[$role]) ? $redirect_map[$role] : 'login.php';

header("Location: $target_page");
exit();
?>
