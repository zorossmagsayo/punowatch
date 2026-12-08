<?php
// REST endpoint: /api/monitoring_visits.php
//   GET                -> list all monitoring visits (with planting activity, site and species info)
//   GET    ?id=        -> one monitoring visit
//   POST   {activity_id, visit_date, alive_count, notes?} -> create
//   PUT    ?id= {same fields} -> update
//   DELETE ?id=        -> delete
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/photo.php';
require __DIR__ . '/_rules.php';
require __DIR__ . '/_history.php';
$user = require_login();
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'POST'], true)) require_role('officer');

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

// Same SELECT for the list and for one visit: joins the planting activity, site and species.
const VISIT_SELECT = 'SELECT c.id, c.activity_id, c.visit_date, c.alive_count, c.photo_path, c.notes, c.created_at,
                             b.quantity_planted, s.name AS site_name, sp.common_name AS species_name
                      FROM monitoring_visits c
                      JOIN planting_activities b ON b.id = c.activity_id
                      JOIN sites s ON s.id = b.site_id
                      JOIN species sp ON sp.id = b.species_id
                      WHERE c.archived_at IS NULL AND b.archived_at IS NULL AND s.archived_at IS NULL AND sp.archived_at IS NULL';

// Reads and validates the JSON body. Returns [activity_id, date, alive_count, photo, notes] or stops with a 422.
function visit_input(): array {
    $in = json_in();
    $activityId = (int)($in['activity_id'] ?? 0);
    $date = trim((string)($in['visit_date'] ?? ''));
    $alive = filter_var($in['alive_count'] ?? null, FILTER_VALIDATE_INT);
    $notes = trim((string)($in['notes'] ?? ''));

    if ($activityId <= 0) json_out(['error' => 'Please choose a planting activity'], 422);

    $d = DateTime::createFromFormat('Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) json_out(['error' => 'Visit date is required'], 422);

    if ($alive === false || $alive < 0) json_out(['error' => 'Alive count must be a whole number, 0 or more'], 422);

    // The alive count can never be higher than the number planted.
    $stmt = db()->prepare('SELECT quantity_planted FROM planting_activities WHERE id = ?');
    $stmt->execute([$activityId]);
    $planted = $stmt->fetchColumn();
    if ($planted === false) json_out(['error' => 'The chosen planting activity does not exist'], 422);
    check_alive_not_above_planted($alive, (int)$planted);
    $photo = photo_input($in['photo_path'] ?? null);

    return [$activityId, $date, $alive, $photo, $notes === '' ? null : $notes];
}

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = db()->prepare(VISIT_SELECT . ' AND c.id = ?');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) json_out(['error' => 'Monitoring visit not found'], 404);
            json_out($row);
        }
        json_out(db()->query(VISIT_SELECT . ' ORDER BY c.visit_date DESC, c.id DESC')->fetchAll());

    case 'POST':
        [$activityId, $date, $alive, $photo, $notes] = visit_input();
        $stmt = db()->prepare('INSERT INTO monitoring_visits (activity_id, visit_date, alive_count, photo_path, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$activityId, $date, $alive, $photo, $notes, $user['id']]);
        record_history($user, 'Add', 'Visits', 'visit', (int)db()->lastInsertId(), 'Visit ' . $date);
        json_out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        [$activityId, $date, $alive, $photo, $notes] = visit_input();
        $stmt = db()->prepare('UPDATE monitoring_visits SET activity_id = ?, visit_date = ?, alive_count = ?, photo_path = ?, notes = ? WHERE id = ? AND archived_at IS NULL');
        $stmt->execute([$activityId, $date, $alive, $photo, $notes, $id]);
        record_history($user, 'Edit', 'Visits', 'visit', $id, 'Visit ' . $date);
        json_out(['ok' => true]);

    case 'DELETE':
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $labelStmt = db()->prepare('SELECT visit_date FROM monitoring_visits WHERE id = ? AND archived_at IS NULL');
        $labelStmt->execute([$id]);
        $dateLabel = $labelStmt->fetchColumn();
        if ($dateLabel === false) json_out(['error' => 'Monitoring visit not found'], 404);
        db()->prepare('UPDATE monitoring_visits SET archived_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([$id]);
        record_history($user, 'Archive/Delete', 'Visits', 'visit', $id, 'Visit ' . $dateLabel);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
