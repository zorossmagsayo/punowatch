<?php
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_history.php';
$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $sql = "SELECT h.id, h.user_name, h.action, h.page_name, h.entity_type, h.entity_id, h.entity_label, h.occurred_at,
        COALESCE(CASE h.entity_type
          WHEN 'site' THEN (SELECT archived_at IS NOT NULL FROM sites WHERE id = h.entity_id)
          WHEN 'species' THEN (SELECT archived_at IS NOT NULL FROM species WHERE id = h.entity_id)
          WHEN 'planting_activity' THEN (SELECT archived_at IS NOT NULL FROM planting_activities WHERE id = h.entity_id)
          WHEN 'visit' THEN (SELECT archived_at IS NOT NULL FROM monitoring_visits WHERE id = h.entity_id)
        END, 0) AS is_archived FROM history h";
    if (($user['role'] ?? '') !== 'officer') $sql .= ' WHERE h.user_id = ' . (int)$user['id'];
    $sql .= ' ORDER BY h.occurred_at DESC, h.id DESC';
    json_out(db()->query($sql)->fetchAll());
}

require_role('officer');
$in = json_in();
$historyId = (int)($in['id'] ?? 0);
$rowStmt = db()->prepare('SELECT * FROM history WHERE id = ?');
$rowStmt->execute([$historyId]);
$row = $rowStmt->fetch();
if (!$row) json_out(['error' => 'History record not found'], 404);

$tables = [
    'site' => ['sites', 'Sites'],
    'species' => ['species', 'Species'],
    'planting_activity' => ['planting_activities', 'Planting Activities'],
    'visit' => ['monitoring_visits', 'Visits'],
];
if (!isset($tables[$row['entity_type']])) json_out(['error' => 'Unsupported record type'], 422);
if ($row['action'] !== 'Archive/Delete') json_out(['error' => 'Only archived records can be restored or permanently deleted'], 409);
[$table, $page] = $tables[$row['entity_type']];
$recordId = (int)$row['entity_id'];

if (($in['action'] ?? '') === 'restore') {
    $stmt = db()->prepare("UPDATE {$table} SET archived_at = NULL WHERE id = ? AND archived_at IS NOT NULL");
    $stmt->execute([$recordId]);
    if (!$stmt->rowCount()) json_out(['error' => 'Record is not archived or no longer exists'], 409);
    record_history($user, 'Restore', $page, $row['entity_type'], $recordId, $row['entity_label']);
    json_out(['ok' => true]);
}

if (($in['action'] ?? '') === 'permanent-delete') {
    $check = db()->prepare("SELECT archived_at FROM {$table} WHERE id = ?");
    $check->execute([$recordId]);
    $archived = $check->fetchColumn();
    if ($archived === false) json_out(['error' => 'Record no longer exists'], 404);
    if ($archived === null) json_out(['error' => 'Archive the record before permanently deleting it'], 409);
    try {
        db()->prepare("DELETE FROM {$table} WHERE id = ?")->execute([$recordId]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') json_out(['error' => 'Archive or permanently delete dependent records first'], 409);
        throw $e;
    }
    json_out(['ok' => true]);
}
json_out(['error' => 'Method not allowed'], 405);
