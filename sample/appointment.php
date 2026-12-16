<?php
// appointment_process.php - 100% Pure PHP
session_start();
require_once 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $patient_name     = trim($_POST['patient_name'] ?? $_POST['name'] ?? '');
    $patient_email    = trim($_POST['patient_email'] ?? $_POST['email'] ?? '');
    $patient_phone    = trim($_POST['patient_phone'] ?? $_POST['phone'] ?? '');
    $department       = trim($_POST['department'] ?? '');
    $doctor_name      = trim($_POST['doctor_name'] ?? 'Any Available Specialist');
    $appointment_date = trim($_POST['appointment_date'] ?? $_POST['date'] ?? '');
    $appointment_time = trim($_POST['appointment_time'] ?? $_POST['time'] ?? '');
    $notes            = trim($_POST['message'] ?? $_POST['notes'] ?? '');
    
    // ታካሚው Login አድርጎ ከሆነ የሱን ID መውሰድ
    $patient_id       = $_SESSION['patient_id'] ?? null;

    // አስፈላጊ መረጃዎች መሞላታቸውን ማረጋገጥ
    if (empty($patient_name) || empty($patient_email) || empty($patient_phone) || empty($department) || empty($appointment_date)) {
        header("Location: welcome.html?appointment=error_empty");
        exit;
    }

    // መረጃውን ወደ appointments ቴብል ማስገባት
    $stmt = $pdo->prepare("INSERT INTO appointments 
        (patient_id, patient_name, patient_email, patient_phone, department, doctor_name, appointment_date, appointment_time, notes) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");

    if ($stmt->execute([$patient_id, $patient_name, $patient_email, $patient_phone, $department, $doctor_name, $appointment_date, $appointment_time, $notes])) {
        // በተሳካ ሁኔታ ዳታቤዝ ገብቷል! ወደ ዋናው ገጽ ይመልሰዋል
        header("Location: welcome.html?appointment=success");
        exit;
    } else {
        header("Location: welcome.html?appointment=failed");
        exit;
    }
} else {
    header("Location: welcome.html");
    exit;
}
?>