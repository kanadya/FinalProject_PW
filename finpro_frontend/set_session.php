<?php
// c:\xampp\htdocs\finpro_frontend\set_session.php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json; charset=UTF-8");

// Retrieve POST JSON input
$input = json_decode(file_get_contents("php://input"), true);

if (isset($input['role'])) {
    $_SESSION['role'] = $input['role'];
    $_SESSION['name'] = isset($input['name']) ? $input['name'] : '';
    $_SESSION['nik'] = isset($input['nik']) ? $input['nik'] : '';
    echo json_encode(["status" => "success", "message" => "Session initialized."]);
} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Role parameter is required."]);
}
?>
