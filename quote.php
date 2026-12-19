<?php
declare(strict_types=1);

// This public route is off unless its private server config explicitly enables it.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

function lmt_reply(int $status, string $code): never
{
    http_response_code($status);
    echo json_encode(['ok' => $status === 202, 'code' => $code], JSON_THROW_ON_ERROR);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    lmt_reply(405, 'method_not_allowed');
}

if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://learningmoroccotours.com') {
    lmt_reply(403, 'origin_not_allowed');
}

$type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
if ($type !== 'application/json') {
    lmt_reply(415, 'unsupported_media_type');
}
const LMT_MAX_REQUEST = 12288;
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > LMT_MAX_REQUEST) {
    lmt_reply(413, 'payload_too_large');
}
$raw = file_get_contents('php://input', false, null, 0, LMT_MAX_REQUEST + 1);
if ($raw === false) {
    lmt_reply(400, 'invalid_request');
}
if (strlen($raw) > LMT_MAX_REQUEST) {
    lmt_reply(413, 'payload_too_large');
}
try {
    $payload = json_decode($raw, false, 6, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    lmt_reply(400, 'invalid_request');
}
if (!$payload instanceof stdClass) {
    lmt_reply(400, 'invalid_request');
}
unset($raw);
$limits = [
    'name' => 120, 'org' => 160, 'email' => 254, 'phone' => 60, 'type' => 140,
    'size' => 80, 'dates' => 120, 'budget' => 120, 'message' => 3500,
    'language' => 2, 'website' => 200,
];
$required = ['name', 'org', 'email', 'language'];
$input = [];
foreach ($limits as $key => $max) {
    if (!property_exists($payload, $key)) {
        if (in_array($key, $required, true)) {
            lmt_reply(422, 'invalid_fields');
        }
        $input[$key] = '';
        continue;
    }
    if (!is_string($payload->{$key}) || strlen($payload->{$key}) > $max) {
        lmt_reply(422, 'invalid_fields');
    }
    $val = trim($payload->{$key});
    if (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $val) ||
        ($key !== 'message' && preg_match('/[\r\n\t]/', $val)) ||
        ($val === '' && in_array($key, $required, true))) {
        lmt_reply(422, 'invalid_fields');
    }
    $input[$key] = $val;
}
unset($payload);
if ($input['website'] !== '' || !filter_var($input['email'], FILTER_VALIDATE_EMAIL) ||
    !in_array($input['language'], ['en', 'fr', 'es', 'de'], true)) {
    lmt_reply(422, 'invalid_fields');
}

// Boundary: canonical private directory, outside the whole active document root.
$siteRoot = realpath((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''));
$privatePath = getenv('LMT_QUOTE_PRIVATE_DIR');
$private = false;
if (is_string($privatePath) && $privatePath !== '') {
    $private = str_starts_with($privatePath, '/') ? realpath($privatePath) : false;
} elseif ($siteRoot !== false && realpath(__DIR__) === $siteRoot) {
    // Shared hosting without process env configuration: one named physical sibling.
    $expected = dirname($siteRoot) . '/lmt-quote-private';
    $fallback = realpath(dirname(__DIR__) . '/lmt-quote-private');
    $private = $fallback === $expected ? $fallback : false;
}
if ($siteRoot === false || $private === false || $private === '/' ||
    $private === $siteRoot || str_starts_with($private, $siteRoot . '/') ||
    !is_file($private . '/config.php') || !is_file($private . '/vendor/autoload.php')) {
    lmt_reply(503, 'service_unavailable');
}

function lmt_admit(string $file, string $key): bool
{
    $handle = @fopen($file, 'c+b');
    if ($handle === false) {
        throw new RuntimeException('rate store');
    }
    try {
        if (!flock($handle, LOCK_EX)) {
            throw new RuntimeException('rate lock');
        }
        $raw = stream_get_contents($handle, 32769);
        if ($raw === false || strlen($raw) > 32768) {
            throw new RuntimeException('rate read');
        }
        $day = gmdate('Y-m-d');
        $state = $raw === '' ? [] : json_decode($raw, true, 8, JSON_THROW_ON_ERROR);
        if (!is_array($state)) {
            throw new RuntimeException('rate state');
        }
        if (($state['day'] ?? '') !== $day) {
            $state = ['day' => $day, 'total' => 0, 'ips' => []];
        }
        $now = time();
        $ip = $state['ips'][$key] ?? ['total' => 0, 'last' => 0];
        if ($state['total'] >= 40 || $ip['total'] >= 4 || $now - $ip['last'] < 45) {
            return false;
        }
        ++$state['total'];
        ++$ip['total'];
        $ip['last'] = $now;
        $state['ips'][$key] = $ip;
        $encoded = json_encode($state, JSON_THROW_ON_ERROR);
        if (!rewind($handle) || fwrite($handle, $encoded) !== strlen($encoded) ||
            !ftruncate($handle, strlen($encoded)) || !fflush($handle)) {
            throw new RuntimeException('rate write');
        }
        return true;
    } finally {
        fclose($handle);
    }
}
try {
    $config = require $private . '/config.php';
    if (!is_array($config) || ($config['enabled'] ?? false) !== true ||
        ($config['smtp_user'] ?? '') !== 'website@learningmoroccotours.com' ||
        !is_string($config['smtp_password'] ?? null) || $config['smtp_password'] === '' ||
        !is_string($config['rate_secret'] ?? null) || strlen($config['rate_secret']) < 32) {
        lmt_reply(503, 'service_unavailable');
    }
    $remote = $_SERVER['REMOTE_ADDR'] ?? '';
    if (!filter_var($remote, FILTER_VALIDATE_IP)) {
        lmt_reply(503, 'service_unavailable');
    }
    $key = hash_hmac('sha256', $remote, $config['rate_secret']);
    if (!lmt_admit($private . '/lmt-quota.json', $key)) {
        header('Retry-After: 60');
        lmt_reply(429, 'rate_limited');
    }

    require $private . '/vendor/autoload.php';
    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = 'smtp.hostinger.com';
    $mail->Port = 465;
    $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
    $mail->SMTPAuth = true;
    $mail->SMTPDebug = 0;
    $mail->Timeout = 10;
    $mail->Username = $config['smtp_user'];
    $mail->Password = $config['smtp_password'];
    $mail->setFrom($config['smtp_user'], 'Learning Morocco Tours website');
    $mail->addAddress('learning@exploremoroccodmc.com');
    $mail->addReplyTo($input['email']);
    $mail->CharSet = 'UTF-8';
    $mail->Subject = 'Learning Morocco Tours – New website enquiry';
    $mail->isHTML(false);
    $labels = [
        'language' => 'Language', 'name' => 'Name', 'org' => 'Organisation',
        'email' => 'Email', 'phone' => 'Phone', 'type' => 'Programme', 'size' => 'Group size',
        'dates' => 'Dates', 'budget' => 'Budget', 'message' => 'Message',
    ];
    $lines = ['New enquiry submitted on learningmoroccotours.com.'];
    foreach ($labels as $key => $label) {
        if ($input[$key] !== '') {
            $lines[] = $label . ': ' . $input[$key];
        }
    }
    $mail->Body = implode("\n\n", $lines); // No marketing or customer auto-reply.
    $mail->send(); // Accepted by authenticated SMTP, not proof of final mailbox delivery.
    lmt_reply(202, 'accepted');
} catch (Throwable) {
    error_log('Learning Morocco Tours quote: private service unavailable.');
    lmt_reply(503, 'service_unavailable');
}
