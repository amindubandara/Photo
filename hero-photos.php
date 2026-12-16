<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$dir = __DIR__ . '/assets/images';
$exclude = [
    'samadhi.jpg',
    'screenshot photo.png',
];

$files = [];
if (is_dir($dir)) {
    foreach (scandir($dir) as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }
        $lower = strtolower($entry);
        if (in_array($lower, $exclude, true) || str_starts_with($lower, 'film-thumb-')) {
            continue;
        }
        $ext = pathinfo($lower, PATHINFO_EXTENSION);
        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            continue;
        }
        $fullPath = $dir . '/' . $entry;
        if (is_file($fullPath)) {
            $files[] = [
                'path' => 'assets/images/' . $entry,
                'mtime' => filemtime($fullPath),
            ];
        }
    }
}

usort($files, fn($a, $b) => $b['mtime'] <=> $a['mtime']);

$seenHashes = [];
$uniquePaths = [];
foreach ($files as $f) {
    $hash = @md5_file(__DIR__ . '/' . $f['path']);
    if ($hash && isset($seenHashes[$hash])) {
        continue;
    }
    if ($hash) {
        $seenHashes[$hash] = true;
    }
    $uniquePaths[] = $f['path'];
}

$allPhotos = $uniquePaths;
$newest = array_slice($allPhotos, 0, 8);

echo json_encode([
    'photos' => $newest,
    'allPhotos' => $allPhotos,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
