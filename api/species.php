<?php
// REST endpoint: /api/species.php
//   GET                                   -> list all species
//   GET    ?id=                           -> one species
//   POST   {common_name, scientific_name?} -> create
//   PUT    ?id= {common_name, scientific_name?} -> update
//   DELETE ?id=                           -> delete (refused if a planting activity uses it)
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_history.php';
$user = require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'GET') require_role('officer');

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

// Reads and validates the JSON body. Returns [common_name, scientific_name] or stops with a 422.
function species_input(): array {
    $in = json_in();
    $common = trim((string)($in['common_name'] ?? ''));
    $scientific = trim((string)($in['scientific_name'] ?? ''));

    if ($common === '' || mb_strlen($common) > 100) {
        json_out(['error' => 'Common name is required (max 100 characters)'], 422);
    }
    if (mb_strlen($scientific) > 150) {
        json_out(['error' => 'Scientific name is too long (max 150 characters)'], 422);
    }
    return [$common, $scientific === '' ? null : $scientific];
}

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = db()->prepare('SELECT id, common_name, scientific_name, created_at FROM species WHERE id = ? AND archived_at IS NULL');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) json_out(['error' => 'Species not found'], 404);
            json_out($row);
        }
        json_out(db()->query('SELECT id, common_name, scientific_name, created_at FROM species WHERE archived_at IS NULL ORDER BY id DESC')->fetchAll());

    case 'POST':
        [$common, $scientific] = species_input();
        $stmt = db()->prepare('INSERT INTO species (common_name, scientific_name) VALUES (?, ?)');
        $stmt->execute([$common, $scientific]);
        record_history($user, 'Add', 'Species', 'species', (int)db()->lastInsertId(), $common);
        json_out(['id' => (int)db()->lastInsertId(), 'common_name' => $common, 'scientific_name' => $scientific], 201);

    case 'PUT':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        [$common, $scientific] = species_input();
        $stmt = db()->prepare('UPDATE species SET common_name = ?, scientific_name = ? WHERE id = ? AND archived_at IS NULL');
        $stmt->execute([$common, $scientific, $id]);
        record_history($user, 'Edit', 'Species', 'species', $id, $common);
        json_out(['ok' => true]);

    case 'DELETE':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $label = db()->prepare('SELECT common_name FROM species WHERE id = ? AND archived_at IS NULL');
        $label->execute([$id]);
        $common = $label->fetchColumn();
        if ($common === false) json_out(['error' => 'Species not found'], 404);
        db()->prepare('UPDATE species SET archived_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$id]);
        record_history($user, 'Archive/Delete', 'Species', 'species', $id, $common);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
