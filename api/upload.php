<?php
// REST endpoint: /api/upload.php
//   POST (multipart form, field "photo") -> saves the photo, returns {photo: "<random name>"}
// Any logged-in user can upload (volunteers record photos too).
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['error' => 'Method not allowed'], 405);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

$file = $_FILES['photo'] ?? null;
$err = $file['error'] ?? UPLOAD_ERR_NO_FILE;
if ($err !== UPLOAD_ERR_OK) {
    $tooBig = in_array($err, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
    json_out(['error' => $tooBig ? 'Photo is too large (max 5 MB)' : 'No photo received'], 422);
}
if ($file['size'] > MAX_BYTES) json_out(['error' => 'Photo is too large (max 5 MB)'], 422);

// Check what the file REALLY is, not what the browser says it is.
$info = @getimagesize($file['tmp_name']);
$types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
if (!$info || !isset($types[$info['mime']])) {
    json_out(['error' => 'Only JPG, PNG or WebP photos are allowed'], 422);
}

$dir = __DIR__ . '/uploads';
if (!is_dir($dir) && !mkdir($dir, 0755, true)) throw new RuntimeException('Cannot create uploads folder');

// A random name: nobody can guess it, and the original file name is never used.
$name = bin2hex(random_bytes(16)) . '.' . $types[$info['mime']];
if (!move_uploaded_file($file['tmp_name'], "$dir/$name")) throw new RuntimeException('Cannot save upload');

json_out(['photo' => $name], 201);