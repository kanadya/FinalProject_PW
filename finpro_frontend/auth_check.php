<?php
// c:\xampp\htdocs\finpro_frontend\auth_check.php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// 1. Prevent Browser Caching so "back" button doesn't bypass auth check
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Cache-Control: post-check=0, pre-check=0", false);
header("Pragma: no-cache");

// 2. Check if the session exists
if (!isset($_SESSION['role'])) {
    // If not logged in, redirect to the default portal
    header("Location: login.php");
    exit();
}

// 3. Check if the logged-in user matches the required role for the page
if (isset($required_role) && $_SESSION['role'] !== $required_role) {
    // Redirect to the appropriate login page based on their active role or default
    $login_redirects = [
        'pasien' => 'login_pasien.php',
        'dokter' => 'login_dokter.php',
        'staff' => 'login_staff.php'
    ];
    
    $target_login = isset($login_redirects[$required_role]) ? $login_redirects[$required_role] : 'login.php';
    header("Location: $target_login");
    exit();
}
?>
