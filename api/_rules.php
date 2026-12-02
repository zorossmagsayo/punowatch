<?php
// The key rules of PunoWatch. The endpoints call these functions.
// They run in PHP, not React, because the browser can be tampered with.
require_once __DIR__ . '/_db.php';

// Rule 5: alive count can never be higher than the quantity planted.
function check_alive_not_above_planted(int $alive, int $planted): void {
    if ($alive > $planted) {
        json_out(['error' => "Alive count cannot be more than the quantity planted ($planted)"], 409);
    }
}

// Rule 6: planted quantity can never be lowered below an alive count already recorded.
function check_quantity_not_below_alive(int $activityId, int $qty): void {
    $stmt = db()->prepare('SELECT MAX(alive_count) FROM monitoring_visits WHERE activity_id = ?');
    $stmt->execute([$activityId]);
    $maxAlive = $stmt->fetchColumn();
    if ($maxAlive !== null && $qty < (int)$maxAlive) {
        json_out(['error' => "Quantity cannot be lower than $maxAlive, the highest alive count already recorded for this planting activity"], 409);
    }
}