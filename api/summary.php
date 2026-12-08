<?php
// REST endpoint: /api/summary.php
//   GET -> totals and survival rates for the dashboard (overall, per site, per species)
//
// Survival is based on each planting activity's LATEST monitoring visit. Activities with no visits yet are
// counted as planted, but left out of the survival rate (we don't know their survival yet).
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require_role('officer');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') json_out(['error' => 'Method not allowed'], 405);

$activities = db()->query(
    'SELECT b.id, b.site_id, b.species_id, b.quantity_planted,
            (SELECT c.alive_count FROM monitoring_visits c WHERE c.activity_id = b.id AND c.archived_at IS NULL
             ORDER BY c.visit_date DESC, c.id DESC LIMIT 1) AS latest_alive
     FROM planting_activities b
     JOIN sites s ON s.id = b.site_id AND s.archived_at IS NULL
     JOIN species sp ON sp.id = b.species_id AND sp.archived_at IS NULL
     WHERE b.archived_at IS NULL'
)->fetchAll();
$sites = db()->query('SELECT id, name FROM sites WHERE archived_at IS NULL ORDER BY name')->fetchAll();
$species = db()->query('SELECT id, common_name FROM species WHERE archived_at IS NULL ORDER BY common_name')->fetchAll();
$visitsCount = (int)db()->query(
    'SELECT COUNT(*) FROM monitoring_visits v
     JOIN planting_activities b ON b.id = v.activity_id AND b.archived_at IS NULL
     JOIN sites s ON s.id = b.site_id AND s.archived_at IS NULL
     JOIN species sp ON sp.id = b.species_id AND sp.archived_at IS NULL
     WHERE v.archived_at IS NULL'
)->fetchColumn();

$monitoringCutoff = db()->query('SELECT DATE_SUB(CURDATE(), INTERVAL 30 DAY)')->fetchColumn();
$needsMonitoringCountQuery = db()->prepare(
    'SELECT COUNT(*)
     FROM planting_activities b
     LEFT JOIN (
         SELECT v.activity_id, MAX(v.visit_date) AS last_visit_date
         FROM monitoring_visits v
         WHERE v.archived_at IS NULL
         GROUP BY v.activity_id
     ) lv ON lv.activity_id = b.id
     JOIN sites s ON s.id = b.site_id AND s.archived_at IS NULL
     JOIN species sp ON sp.id = b.species_id AND sp.archived_at IS NULL
     WHERE b.archived_at IS NULL AND (lv.last_visit_date IS NULL OR lv.last_visit_date < :cutoff)'
);
$needsMonitoringCountQuery->execute(['cutoff' => $monitoringCutoff]);
$needsMonitoringCount = (int)$needsMonitoringCountQuery->fetchColumn();

$needsMonitoringQuery = db()->prepare(
    'SELECT b.id, b.quantity_planted, b.date_planted, s.name AS site_name,
            sp.common_name AS species_name, lv.last_visit_date
     FROM planting_activities b
     JOIN sites s ON s.id = b.site_id
     JOIN species sp ON sp.id = b.species_id
     LEFT JOIN (
         SELECT v.activity_id, MAX(v.visit_date) AS last_visit_date
         FROM monitoring_visits v
         WHERE v.archived_at IS NULL
         GROUP BY v.activity_id
     ) lv ON lv.activity_id = b.id
     WHERE b.archived_at IS NULL AND s.archived_at IS NULL AND sp.archived_at IS NULL
       AND (lv.last_visit_date IS NULL OR lv.last_visit_date < :cutoff)
     ORDER BY (lv.last_visit_date IS NOT NULL), lv.last_visit_date ASC, b.date_planted ASC, b.id ASC
     LIMIT 5'
);
$needsMonitoringQuery->execute(['cutoff' => $monitoringCutoff]);
$needsMonitoringPlantings = $needsMonitoringQuery->fetchAll();

// Survival by month of visit: alive / planted across every visit made in that month (for the dashboard line chart).
$trend = array_map(function (array $m): array {
    return [
        'month' => $m['month'],
        'visits' => (int)$m['visits'],
        'survival_rate' => (int)$m['planted'] > 0 ? round((int)$m['alive'] / (int)$m['planted'] * 100, 1) : null,
    ];
}, db()->query(
    "SELECT DATE_FORMAT(v.visit_date, '%Y-%m') AS month, COUNT(*) AS visits,
            SUM(v.alive_count) AS alive, SUM(a.quantity_planted) AS planted
     FROM monitoring_visits v
     JOIN planting_activities a ON a.id = v.activity_id AND a.archived_at IS NULL
     JOIN sites s ON s.id = a.site_id AND s.archived_at IS NULL
     JOIN species sp ON sp.id = a.species_id AND sp.archived_at IS NULL
     WHERE v.archived_at IS NULL
     GROUP BY month
     ORDER BY month"
)->fetchAll());

// Adds one planting activity to a running total.
function add_activity(array &$t, array $b): void {
    $t['activities']++;
    $t['planted'] += (int)$b['quantity_planted'];
    if ($b['latest_alive'] !== null) {
        $t['visited_planted'] += (int)$b['quantity_planted'];
        $t['alive'] += (int)$b['latest_alive'];
    }
}

// Survival percentage (one decimal), or null when nothing has been visited yet.
function survival_rate(array $t): ?float {
    return $t['visited_planted'] > 0 ? round($t['alive'] / $t['visited_planted'] * 100, 1) : null;
}

function new_total(array $extra = []): array {
    return $extra + ['activities' => 0, 'planted' => 0, 'visited_planted' => 0, 'alive' => 0];
}

$overall = new_total();
$bySite = [];
foreach ($sites as $s) $bySite[$s['id']] = new_total(['id' => (int)$s['id'], 'name' => $s['name']]);
$bySpecies = [];
foreach ($species as $s) $bySpecies[$s['id']] = new_total(['id' => (int)$s['id'], 'name' => $s['common_name']]);

foreach ($activities as $b) {
    add_activity($overall, $b);
    if (isset($bySite[$b['site_id']])) add_activity($bySite[$b['site_id']], $b);
    if (isset($bySpecies[$b['species_id']])) add_activity($bySpecies[$b['species_id']], $b);
}

$withRate = fn(array $t) => $t + ['survival_rate' => survival_rate($t)];


// Sites ranked by survival rate: best first. Sites with no visits yet go last and get no rank.
$ranking = array_map($withRate, array_values($bySite));
usort($ranking, function (array $a, array $b): int {
    if ($a['survival_rate'] === null && $b['survival_rate'] === null) return strcmp($a['name'], $b['name']);
    if ($a['survival_rate'] === null) return 1;
    if ($b['survival_rate'] === null) return -1;
    return $b['survival_rate'] <=> $a['survival_rate'];
});
$pos = 0; $rank = 0; $prev = null;
foreach ($ranking as &$r) {
    if ($r['survival_rate'] === null) { $r['rank'] = null; continue; }
    $pos++;
    if ($r['survival_rate'] !== $prev) { $rank = $pos; $prev = $r['survival_rate']; } // equal rates share a rank
    $r['rank'] = $rank;
}
unset($r);

json_out([
    'sites' => count($sites),
    'species' => count($species),
    'activities' => count($activities),
    'visits' => $visitsCount,
    'needs_monitoring_count' => $needsMonitoringCount,
    'needs_monitoring_plantings' => $needsMonitoringPlantings,
    'planted' => $overall['planted'],
    'visited_planted' => $overall['visited_planted'],
    'alive' => $overall['alive'],
    'survival_rate' => survival_rate($overall),
    'by_site' => array_map($withRate, array_values($bySite)),
    'by_species' => array_map($withRate, array_values($bySpecies)),
    'ranking' => $ranking,
    'trend' => $trend,

]);
