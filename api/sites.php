<?php
// REST endpoint: /api/sites.php
//   GET                          -> list all sites
//   GET    ?id=                  -> one site
//   POST   {name, location, description?}  -> create
//   PUT    ?id= {name, location, description?} -> update
//   DELETE ?id=                  -> delete (also deletes that site's planting activities and monitoring visits)

require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_history.php';
$user = require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'GET') require_role('officer');

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

// Reads and validates the JSON body. Returns [name, location, description] or stops with a 422.
function site_input(): array {
    $in = json_in();
    $name = trim((string)($in['name'] ?? ''));
    $location = trim((string)($in['location'] ?? ''));
    $description = trim((string)($in['description'] ?? ''));

    if ($name === '' || mb_strlen($name) > 100) {
        json_out(['error' => 'Name is required (max 100 characters)'], 422);
    }
    if ($location === '' || mb_strlen($location) > 255) {
        json_out(['error' => 'Location is required (max 255 characters)'], 422);
    }
    return [$name, $location, $description === '' ? null : $description];
}

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = db()->prepare('SELECT id, name, location, description, created_at FROM sites WHERE id = ? AND archived_at IS NULL');
            $stmt->execute([$id]);
            $site = $stmt->fetch();
            if (!$site) json_out(['error' => 'Site not found'], 404);
            json_out($site);
        }
        json_out(db()->query('SELECT id, name, location, description, created_at FROM sites WHERE archived_at IS NULL ORDER BY id DESC')->fetchAll());

    case 'POST':
        [$name, $location, $description] = site_input();
        $stmt = db()->prepare('INSERT INTO sites (name, location, description) VALUES (?, ?, ?)');
        $stmt->execute([$name, $location, $description]);
        record_history($user, 'Add', 'Sites', 'site', (int)db()->lastInsertId(), $name);
        json_out(['id' => (int)db()->lastInsertId(), 'name' => $name, 'location' => $location, 'description' => $description], 201);

    case 'PUT':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        [$name, $location, $description] = site_input();
        $stmt = db()->prepare('UPDATE sites SET name = ?, location = ?, description = ? WHERE id = ? AND archived_at IS NULL');
        $stmt->execute([$name, $location, $description, $id]);
        record_history($user, 'Edit', 'Sites', 'site', $id, $name);
        json_out(['ok' => true]);

    case 'DELETE':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $label = db()->prepare('SELECT name FROM sites WHERE id = ? AND archived_at IS NULL');
        $label->execute([$id]);
        $name = $label->fetchColumn();
        if ($name === false) json_out(['error' => 'Site not found'], 404);
        db()->prepare('UPDATE sites SET archived_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$id]);
        record_history($user, 'Archive/Delete', 'Sites', 'site', $id, $name);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
