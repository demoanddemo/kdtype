<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$minLength = isset($_GET['minLength']) ? (int) $_GET['minLength'] : 3;
$maxLength = isset($_GET['maxLength']) ? (int) $_GET['maxLength'] : 6;

$minLength = max(1, $minLength);
$maxLength = max($minLength, $maxLength);

$word = kd_pick_random_word($minLength, $maxLength);

if ($word === null) {
    kd_json([
        'error' => 'No words available for the requested length range.',
        'minLength' => $minLength,
        'maxLength' => $maxLength,
    ], 404);
    return;
}

header('Cache-Control: no-store, no-cache, must-revalidate');

kd_json([
    'word' => $word,
    'length' => strlen($word),
    'minLength' => $minLength,
    'maxLength' => $maxLength,
    'wordCount' => count(kd_load_words()),
    'generatedAt' => gmdate('c'),
]);
