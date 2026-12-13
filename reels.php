<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$folderUrl = 'https://drive.google.com/drive/folders/1Np4-S2qVqYQtKcpQm2Uk6EMIgtrEF3Qq';
$fallbackFile = __DIR__ . '/reels.json';

function loadFallback($file) {
    if (is_file($file)) {
        $data = json_decode(file_get_contents($file), true);
        if (is_array($data)) {
            return $data;
        }
    }
    return [];
}

$fallback = loadFallback($fallbackFile);
$knownById = [];
foreach ($fallback as $item) {
    if (!empty($item['id'])) {
        $knownById[$item['id']] = $item;
    }
}

$context = stream_context_create([
    'http' => [
        'timeout' => 8,
        'user_agent' => 'Mozilla/5.0 (compatible; PhotoBakerySync/1.0)',
    ],
]);

$html = @file_get_contents($folderUrl, false, $context);
if ($html === false || strlen($html) < 500) {
    echo json_encode(['source' => 'fallback', 'reels' => $fallback], JSON_PRETTY_PRINT);
    exit;
}

preg_match_all('/data-id="([a-zA-Z0-9_-]{25,40})"/', $html, $matches);
$ids = array_values(array_unique($matches[1] ?? []));

if (empty($ids)) {
    echo json_encode(['source' => 'fallback', 'reels' => $fallback], JSON_PRETTY_PRINT);
    exit;
}

$reels = [];
$index = 1;
foreach ($ids as $id) {
    if (isset($knownById[$id])) {
        $reels[] = $knownById[$id];
    } else {
        $num = str_pad((string)$index, 2, '0', STR_PAD_LEFT);
        $reels[] = [
            'id' => $id,
            'title' => "Wedding Reel {$num}",
            'subtitle' => 'New Upload',
            'poster' => "https://drive.google.com/thumbnail?id={$id}&sz=w1000",
        ];
    }
    $index++;
}

echo json_encode(['source' => 'drive', 'reels' => $reels], JSON_PRETTY_PRINT);
