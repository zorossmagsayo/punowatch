<?php
// Shared helper: checks the photo name that React sends with a planting activity or a monitoring visit.
// Only a name that api/upload.php really created (and still exists) is accepted.
function photo_input($value): ?string {
    $p = trim((string)($value ?? ''));
    if ($p === '') return null;
    if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $p) || !is_file(__DIR__ . '/uploads/' . $p)) {
        json_out(['error' => 'Invalid photo. Please upload it again.'], 422);
    }
    return $p;
}