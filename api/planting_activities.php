<?php
// REST endpoint: /api/planting_activities.php
//   GET                -> list all planting activities (with site and species names)
//   GET    ?id=        -> one planting activity
//   POST   {site_id, species_id, group_name, quantity_planted, date_planted, photo_path?, notes?} -> create
//   PUT    ?id= {same fields} -> update (officer only)
//   DELETE ?id=        -> delete (officer only; also deletes that activity's monitoring visits)
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/photo.php';
require __DIR__ . '/_rules.php';
require __DIR__ . '/_history.php';
$user = require_login();
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'POST'], true)) require_role('officer');

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

// Same SELECT for the list and for one planting activity: joins the names of the site and species.
const ACTIVITY_SELECT = 'SELECT b.id, b.site_id, b.species_id, b.group_name, b.quantity_planted, b.date_planted, b.photo_path, b.notes, b.created_at,
                            s.name AS site_name, sp.common_name AS species_name,
                             (SELECT c.alive_count FROM monitoring_visits c WHERE c.activity_id = b.id AND c.archived_at IS NULL
                              ORDER BY c.visit_date DESC, c.id DESC LIMIT 1) AS latest_alive
                      FROM planting_activities b
                      JOIN sites s ON s.id = b.site_id
                      JOIN species sp ON sp.id = b.species_id
                      WHERE b.archived_at IS NULL AND s.archived_at IS NULL AND sp.archived_at IS NULL';

// Reads and validates the JSON body. Returns [site_id, species_id, group, quantity, date, photo, notes] or stops with a 422.
function activity_input(): array {
    $in = json_in();
    $siteId = (int)($in['site_id'] ?? 0);
    $speciesId = (int)($in['species_id'] ?? 0);
    $group = trim((string)($in['group_name'] ?? ''));
    $qty = filter_var($in['quantity_planted'] ?? null, FILTER_VALIDATE_INT);
    $date = trim((string)($in['date_planted'] ?? ''));
    $notes = trim((string)($in['notes'] ?? ''));

    if ($siteId <= 0) json_out(['error' => 'Please choose a site'], 422);
    if ($speciesId <= 0) json_out(['error' => 'Please choose a species'], 422);
    if ($group === '' || mb_strlen($group) > 100) {
        json_out(['error' => 'Group or school name is required (max 100 characters)'], 422);
    }
    if ($qty === false || $qty < 1) json_out(['error' => 'Quantity must be a whole number of at least 1'], 422);

    $d = DateTime::createFromFormat('Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) json_out(['error' => 'Date planted is required'], 422);

    $photo = photo_input($in['photo_path'] ?? null);

    return [$siteId, $speciesId, $group, $qty, $date, $photo, $notes === '' ? null : $notes];
}

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = db()->prepare(ACTIVITY_SELECT . ' AND b.id = ?');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) json_out(['error' => 'Planting activity not found'], 404);
            json_out($row);
        }
        json_out(db()->query(ACTIVITY_SELECT . ' ORDER BY b.date_planted DESC, b.id DESC')->fetchAll());

    case 'POST':
        [$siteId, $speciesId, $group, $qty, $date, $photo, $notes] = activity_input();
        $pdo = db();
        try {
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO planting_activities (site_id, species_id, group_name, quantity_planted, date_planted, photo_path, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([$siteId, $speciesId, $group, $qty, $date, $photo, $notes, $user['id']]);
            $activityId = (int)$pdo->lastInsertId();

            $visit = $pdo->prepare('INSERT INTO monitoring_visits (activity_id, visit_date, alive_count, photo_path, notes, created_by) VALUES (?, ?, ?, NULL, NULL, ?)');
            $visit->execute([$activityId, $date, $qty, $user['id']]);
            $pdo->commit();
            record_history($user, 'Add', 'Planting Activities', 'planting_activity', $activityId, "$group planting");
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            // 23000 = foreign key constraint: the chosen site or species does not exist
            if ($e->getCode() === '23000') json_out(['error' => 'The chosen site or species does not exist'], 422);
            throw $e;
        }
        json_out(['id' => $activityId], 201);

    case 'PUT':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        [$siteId, $speciesId, $group, $qty, $date, $photo, $notes] = activity_input();

        // The planted quantity can never drop below an alive count that was already recorded.
        check_quantity_not_below_alive($id, $qty);
        
        try {
            $stmt = db()->prepare('UPDATE planting_activities SET site_id = ?, species_id = ?, group_name = ?, quantity_planted = ?, date_planted = ?, photo_path = ?, notes = ? WHERE id = ? AND archived_at IS NULL');
            $stmt->execute([$siteId, $speciesId, $group, $qty, $date, $photo, $notes, $id]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') json_out(['error' => 'The chosen site or species does not exist'], 422);
            throw $e;
        }
        record_history($user, 'Edit', 'Planting Activities', 'planting_activity', $id, "$group planting");
        json_out(['ok' => true]);

    case 'DELETE':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $labelStmt = db()->prepare('SELECT group_name FROM planting_activities WHERE id = ? AND archived_at IS NULL');
        $labelStmt->execute([$id]);
        $groupName = $labelStmt->fetchColumn();
        if ($groupName === false) json_out(['error' => 'Planting activity not found'], 404);
        db()->prepare('UPDATE planting_activities SET archived_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$id]);
        record_history($user, 'Archive/Delete', 'Planting Activities', 'planting_activity', $id, "$groupName planting");
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
