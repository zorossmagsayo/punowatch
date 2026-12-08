<?php
function record_history(array $user, string $action, string $page, string $entity, int $id, string $label): void {
    $stmt = db()->prepare('INSERT INTO history (user_id, user_name, action, page_name, entity_type, entity_id, entity_label) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$user['id'] ?? null, $user['name'] ?? 'Unknown', $action, $page, $entity, $id, mb_substr($label, 0, 255)]);
}
