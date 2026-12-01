<?php
declare(strict_types=1);

// Optional loopback transport for the Selecta development server.
const RESOURCE_LIMIT = 2097152;

function remoteHost(string $url): string
{
    $parts = parse_url($url);
    $scheme = strtolower($parts['scheme'] ?? '');
    if (!$parts || !filter_var($url, FILTER_VALIDATE_URL) || preg_match('/[\\\\\x00-\x20\x7f]/', $url)
        || !in_array($scheme, ['http', 'https'], true)
        || isset($parts['port']) && $parts['port'] !== ($scheme === 'https' ? 443 : 80)
        || isset($parts['user']) || isset($parts['pass']) || isset($parts['fragment'])) {
        throw new RuntimeException('hostDenied');
    }
    $host = strtolower($parts['host'] ?? '');
    if (!filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME) || !str_contains($host, '.')
        || preg_match('/(?:^|\.)(?:localhost|local|internal|[0-9]+|0x[0-9a-f]+)\.?$/iD', $host)) {
        throw new RuntimeException('hostDenied');
    }
    return $host;
}

function publicAddress(string $host): string
{
    // Pin the validated address for this connection; never ask curl to resolve it again.
    $records = @dns_get_record($host, DNS_A | DNS_AAAA);
    if (!$records) {
        throw new RuntimeException('unavailable');
    }
    foreach ($records as $record) {
        $ip = $record['ip'] ?? $record['ipv6'] ?? null;
        if (!$ip) continue;
        if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_GLOBAL_RANGE)) {
            throw new RuntimeException('hostDenied');
        }
        $packed = inet_pton($ip);
        if (strlen($packed) === 4 && ord($packed[0]) >= 224
            || strlen($packed) === 16 && (ord($packed[0]) & 0xe0) !== 0x20) {
            throw new RuntimeException('hostDenied');
        }
        $addresses[] = $ip;
    }
    if (empty($addresses)) throw new RuntimeException('unavailable');
    // Prefer IPv4 on hosts with DNS AAAA records but no local IPv6 route.
    foreach ($addresses as $ip) {
        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) return $ip;
    }
    return $addresses[0];
}

function readResource(string $url, string $kind): array
{
    $deadline = microtime(true) + 15;
    $remainingBytes = RESOURCE_LIMIT;
    for ($hop = 0; $hop <= 3; $hop++) {
        $host = remoteHost($url);
        $port = str_starts_with(strtolower($url), 'https:') ? 443 : 80;
        $ip = publicAddress($host);
        $address = str_contains($ip, ':') ? "[$ip]" : $ip;
        $timeLeft = (int)(($deadline - microtime(true)) * 1000);
        if ($timeLeft <= 0) throw new RuntimeException('limit');
        $body = '';
        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_RESOLVE => ["$host:$port:$address"],
            CURLOPT_PROXY => '',
            CURLOPT_CONNECTTIMEOUT_MS => min(5000, $timeLeft),
            CURLOPT_TIMEOUT_MS => $timeLeft,
            CURLOPT_HTTPHEADER => ['Accept: ' . ($kind === 'page' ? 'text/html, application/xhtml+xml' : 'text/css')],
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'Selecta local theme importer',
            CURLOPT_WRITEFUNCTION => static function ($curl, string $chunk) use (&$body, &$remainingBytes): int {
                $remainingBytes -= strlen($chunk);
                if ($remainingBytes < 0) return 0;
                $body .= $chunk;
                return strlen($chunk);
            },
        ]);
        $ok = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $redirect = curl_getinfo($curl, CURLINFO_REDIRECT_URL);
        $contentType = strtolower(trim(explode(';', (string)curl_getinfo($curl, CURLINFO_CONTENT_TYPE))[0]));
        $peer = curl_getinfo($curl, CURLINFO_PRIMARY_IP);
        if ($remainingBytes < 0 || curl_errno($curl) === CURLE_OPERATION_TIMEDOUT) throw new RuntimeException('limit');
        if ($ok === false || !$peer || inet_pton($peer) !== inet_pton($ip)) throw new RuntimeException('unavailable');
        if (in_array($status, [301, 302, 303, 307, 308], true) && $redirect) {
            $url = explode('#', $redirect, 2)[0];
            continue;
        }
        $types = $kind === 'page' ? ['text/html', 'application/xhtml+xml'] : ['text/css'];
        if ($status < 200 || $status >= 300 || !in_array($contentType, $types, true)) {
            throw new RuntimeException('unavailable');
        }
        return ['url' => $url, 'text' => $body];
    }
    throw new RuntimeException('limit');
}

if (PHP_SAPI === 'cli') return;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$host = $_SERVER['HTTP_HOST'] ?? '';
if (PHP_SAPI !== 'cli-server'
    || !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
    || !preg_match('/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/D', $host)
    || ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'http://' . $host
    || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST'
    || ($_SERVER['HTTP_X_SELECTA_IMPORT'] ?? '') !== '1'
    || ($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json') {
    http_response_code(403);
    echo '{"error":"helperUnavailable"}';
    return;
}

$input = file_get_contents('php://input', false, null, 0, 8193);
$request = strlen($input) <= 8192 ? json_decode($input, true) : null;
if (!is_array($request) || !is_string($request['url'] ?? null) || !in_array($request['kind'] ?? null, ['page', 'css'], true)) {
    http_response_code(400);
    echo '{"error":"invalidUrl"}';
    return;
}
try {
    echo json_encode(readResource($request['url'], $request['kind']), JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    $code = $error->getMessage();
    if (!in_array($code, ['hostDenied', 'limit'], true)) {
        $code = $request['kind'] === 'page' ? 'pageUnavailable' : 'cssUnavailable';
    }
    http_response_code($code === 'hostDenied' ? 403 : 422);
    echo json_encode(['error' => $code]);
}
