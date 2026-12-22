<?php
/**
 * BSMART (Pty) Ltd — Secure Contact Form Mailer
 * Compatible with standard cPanel hosting (Apache / LiteSpeed + PHP 8.x).
 *
 * BEFORE GOING LIVE:
 * 1. Update RECIPIENT_EMAIL to the inbox that should receive website inquiries.
 * 2. Update SENDER_EMAIL to an address on your actual hosted domain (e.g. noreply@bsmart.co.ls)
 *    so SPF/DKIM alignment passes and messages avoid spam folders.
 */
declare(strict_types=1);

const RECIPIENT_EMAIL = 'lucy@bsmart.co.ls';
const SENDER_EMAIL    = 'noreply@bsmart.co.ls'; // Ensure this mailbox or alias exists in cPanel
const SENDER_NAME     = 'BSMART Website Inquiry';
const MIN_SUBMIT_GAP  = 10;  // Minimum seconds between submissions per session
const MAX_PER_HOUR    = 5;   // Maximum submissions per hour per session

// Security & JSON Response Headers
header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

function respond(int $status, bool $success, string $message): never
{
    http_response_code($status);
    echo json_encode([
        'success' => $success,
        'message' => $message,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function clean_header_value(string $value): string
{
    return trim(str_replace(["\r", "\n", "\0", '%0a', '%0d', '%0A', '%0D'], '', $value));
}

// 1. Restrict HTTP Method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, false, 'Invalid request method.');
}

// 2. Same-Host Origin Check (when Origin header is supplied by browser)
if (!empty($_SERVER['HTTP_ORIGIN']) && !empty($_SERVER['HTTP_HOST'])) {
    $originHost = parse_url((string)$_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $serverHost = preg_replace('/:\d+$/', '', (string)$_SERVER['HTTP_HOST']);
    if ($originHost && strcasecmp($originHost, (string)$serverHost) !== 0) {
        respond(403, false, 'Cross-origin form submissions are not permitted.');
    }
}

// 3. Secure Session Startup
$isHttps = (
    (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
    (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443) ||
    (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https')
);

session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'secure'   => $isHttps,
    'httponly' => true,
    'samesite' => 'Lax',
]);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

// 4. Anti-Spam Honeypot Check
$honeypot = trim((string)($_POST['website_url'] ?? ''));
if ($honeypot !== '') {
    // Pretend success to bots without dispatching email.
    respond(200, true, 'Thank you. Your inquiry has been received.');
}

// 5. CSRF Token Verification
$submittedToken = (string)($_POST['csrf_token'] ?? '');
$sessionToken   = (string)($_SESSION['bsmart_csrf_token'] ?? '');

if ($submittedToken === '' || $sessionToken === '' || !hash_equals($sessionToken, $submittedToken)) {
    respond(403, false, 'Security check expired. Please refresh the page and submit your inquiry again.');
}

// 6. Lightweight Session Rate Limiting
$now = time();
$history = array_filter(
    is_array($_SESSION['bsmart_mail_log'] ?? null) ? $_SESSION['bsmart_mail_log'] : [],
    static fn($ts): bool => is_int($ts) && ($now - $ts) < 3600
);

if (!empty($history)) {
    $lastSubmit = max($history);
    if (($now - $lastSubmit) < MIN_SUBMIT_GAP) {
        respond(429, false, 'Please wait a few seconds before sending another message.');
    }
    if (count($history) >= MAX_PER_HOUR) {
        respond(429, false, 'Submission limit reached for this session. Please call +266 6206 6965.');
    }
}

// 7. Input Extraction & Sanitization
$rawName     = (string)($_POST['full_name'] ?? '');
$rawEmail    = (string)($_POST['email'] ?? '');
$rawPhone    = (string)($_POST['phone'] ?? '');
$rawDivision = (string)($_POST['division'] ?? '');
$rawMessage  = (string)($_POST['message'] ?? '');

$fullName = clean_header_value(strip_tags($rawName));
$email    = clean_header_value($rawEmail);
$phone    = clean_header_value(strip_tags($rawPhone));
$division = clean_header_value(strip_tags($rawDivision));
$message  = trim(str_replace("\0", '', strip_tags($rawMessage)));

// 8. Validation Rules
if (mb_strlen($fullName) < 2 || mb_strlen($fullName) > 120) {
    respond(422, false, 'Please enter your full name (2 to 120 characters).');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) {
    respond(422, false, 'Please provide a valid email address.');
}

if ($phone !== '' && !preg_match('/^[+]?[0-9\s()-]{7,20}$/', $phone)) {
    respond(422, false, 'Please provide a valid phone number.');
}

$allowedDivisions = [
    'Cosmetics Manufacturing',
    'Household Detergents Manufacturing',
    'Herbal Pharmaceutical Products',
    'Food Processing Division',
    'Agriculture Division',
    'General Inquiry / Distribution',
];

if (!in_array($division, $allowedDivisions, true)) {
    respond(422, false, 'Please select a valid BSMART business division.');
}

if (mb_strlen($message) < 10 || mb_strlen($message) > 3000) {
    respond(422, false, 'Please enter a message between 10 and 3000 characters.');
}

// 9. Compose Plain-Text Email (safe from HTML/XSS injection in mail clients)
$subject = sprintf('[BSMART Website] %s — %s', $division, $fullName);
$subject = clean_header_value($subject);

$bodyLines = [
    'New website inquiry submitted via BSMART Contact Form',
    str_repeat('-', 54),
    'Full Name : ' . $fullName,
    'Email     : ' . $email,
    'Phone     : ' . ($phone !== '' ? $phone : 'Not provided'),
    'Division  : ' . $division,
    'Submitted : ' . gmdate('Y-m-d H:i:s') . ' UTC',
    str_repeat('-', 54),
    '',
    'Message:',
    $message,
    '',
];
$body = implode("\r\n", $bodyLines);

// Use hosted domain in From header for SPF/DKIM deliverability; visitor in Reply-To.
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: ' . SENDER_NAME . ' <' . SENDER_EMAIL . '>',
    'Reply-To: ' . $fullName . ' <' . $email . '>',
    'X-Mailer: PHP/' . phpversion(),
];

$sent = @mail(RECIPIENT_EMAIL, $subject, $body, implode("\r\n", $headers));

if (!$sent) {
    respond(500, false, 'The mail server could not deliver your message right now. Please call +266 6206 6965 or email lucy@bsmart.co.ls.');
}

// Rotate CSRF token and record timestamp after successful send
$history[] = $now;
$_SESSION['bsmart_mail_log']   = array_values($history);
$_SESSION['bsmart_csrf_token'] = bin2hex(random_bytes(32));

respond(200, true, 'Thank you, ' . $fullName . '. Your inquiry for ' . $division . ' has been sent successfully. Our team will respond shortly.');
