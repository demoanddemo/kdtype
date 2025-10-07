<?php

declare(strict_types=1);

const KD_WORDS_DIR = __DIR__ . '/../data/words';

/**
 * Load the available words from disk and cache the result for reuse.
 *
 * @return array<int, string>
 */
function kd_load_words(): array
{
    static $cache = null;

    if (is_array($cache)) {
        return $cache;
    }

    $wordFiles = glob(KD_WORDS_DIR . '/*.json') ?: [];
    $words = [];

    foreach ($wordFiles as $file) {
        $basename = basename($file);
        if ($basename === 'bad-words.json') {
            continue;
        }

        $contents = file_get_contents($file);
        if ($contents === false) {
            continue;
        }

        $data = json_decode($contents, true);
        if (!is_array($data)) {
            continue;
        }

        foreach ($data as $word) {
            $normalized = strtolower(trim((string) $word));
            if ($normalized !== '') {
                $words[] = $normalized;
            }
        }
    }

    $badWordsPath = KD_WORDS_DIR . '/bad-words.json';
    $badWords = [];
    if (is_file($badWordsPath)) {
        $badContents = file_get_contents($badWordsPath);
        if ($badContents !== false) {
            $badData = json_decode($badContents, true);
            if (is_array($badData)) {
                foreach ($badData as $badWord) {
                    $badWords[strtolower((string) $badWord)] = true;
                }
            }
        }
    }

    $words = array_values(array_filter($words, static function (string $word) use ($badWords) {
        return !isset($badWords[$word]);
    }));

    $cache = $words;
    return $cache;
}

/**
 * Pick a random word that fits within the desired length range.
 *
 * @param int $minLength
 * @param int $maxLength
 *
 * @return string|null
 */
function kd_pick_random_word(int $minLength, int $maxLength): ?string
{
    $min = max(1, $minLength);
    $max = max($min, $maxLength);

    $words = array_values(array_filter(kd_load_words(), static function (string $word) use ($min, $max) {
        $length = strlen($word);
        return $length >= $min && $length <= $max;
    }));

    if (empty($words)) {
        return null;
    }

    $index = random_int(0, count($words) - 1);
    return $words[$index];
}

/**
 * Send a JSON response to the browser.
 *
 * @param array<string, mixed> $payload
 * @param int                  $status
 */
function kd_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}
