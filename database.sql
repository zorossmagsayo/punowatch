-- PunoWatch: Seedling Survival Monitor
-- Your tables and sample data.
-- The server imports this file into YOUR database whenever it changes
-- (that resets the tables, so keep your sample data in here).
-- Do NOT add CREATE DATABASE or USE lines; the server picks the database for you.
-- Demo logins: officer1 = officer@123, volunteer1 = volunteer@123

-- Drop child tables first so this file can be re-imported locally in phpMyAdmin.
DROP TABLE IF EXISTS monitoring_visits;
DROP TABLE IF EXISTS planting_activities;
DROP TABLE IF EXISTS history;
-- Old table names (before the rename), so a database that already has them gets cleaned up too.
DROP TABLE IF EXISTS checks;
DROP TABLE IF EXISTS batches;
DROP TABLE IF EXISTS species;
DROP TABLE IF EXISTS sites;
DROP TABLE IF EXISTS notes;
DROP TABLE IF EXISTS users;

-- Where seedlings are planted
CREATE TABLE sites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(255) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  archived_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Kinds of seedlings
CREATE TABLE species (
  id INT AUTO_INCREMENT PRIMARY KEY,
  common_name VARCHAR(100) NOT NULL,
  scientific_name VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  archived_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Accounts. Only a hash of the password is stored, never the password itself.
-- role: 'volunteer' records plantings and visits; 'officer' manages sites/species and sees the survival ranking.
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('volunteer','officer') NOT NULL DEFAULT 'volunteer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One planting event: this many seedlings of this species at this site on this date
CREATE TABLE planting_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  site_id INT NOT NULL,
  species_id INT NOT NULL,
  group_name VARCHAR(100) NULL,        -- school or group that planted (used in a later step)
  quantity_planted INT NOT NULL,
  date_planted DATE NOT NULL,
  photo_path VARCHAR(255) NULL,        -- planting photo (used in a later step)
  notes TEXT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  archived_at TIMESTAMP NULL,
  FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE RESTRICT,
  FOREIGN KEY (species_id) REFERENCES species(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A monitoring visit: on this date, this many seedlings from the planting activity were still alive
CREATE TABLE monitoring_visits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activity_id INT NOT NULL,
  visit_date DATE NOT NULL,
  alive_count INT NOT NULL,
  photo_path VARCHAR(255) NULL,        -- visit photo (used in a later step)
  notes TEXT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  archived_at TIMESTAMP NULL,
  FOREIGN KEY (activity_id) REFERENCES planting_activities(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Shared audit history for supported record changes.
CREATE TABLE history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  user_name VARCHAR(100) NOT NULL,
  action ENUM('Add','Edit','Archive/Delete','Restore') NOT NULL,
  page_name VARCHAR(40) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id INT NOT NULL,
  entity_label VARCHAR(255) NOT NULL,
  occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (occurred_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
 
-- ---------- Sample data ----------

INSERT INTO users (name, password_hash, role) VALUES
  ('officer1',   '$2y$12$k1KlMl3h3CsP4GPuRI3H5uLseTzN4fZClIRm3XQugLdNj2UepLWuC', 'officer'),
  ('volunteer1', '$2y$12$ab353V3EzvvvWz.hrW4.R.pFXSvNIYooceGYWINi.ptU4NMtgmXPS', 'volunteer');

INSERT INTO sites (name, location, description) VALUES
  ('Riverside Plot A', 'Barangay riverbank, north side', 'Flat area near the river, gets flooded in heavy rain.'),
  ('Hillside Plot B', 'East slope above the school', 'Sloped, well-drained soil.'),
  ('Mangrove Strip C', 'Coastal edge, near the fish pond', 'Tidal area for mangrove planting.');

INSERT INTO species (common_name, scientific_name) VALUES
  ('Narra', 'Pterocarpus indicus'),
  ('Mahogany', 'Swietenia macrophylla'),
  ('Molave', 'Vitex parviflora'),
  ('Bakawan', 'Rhizophora apiculata');

INSERT INTO planting_activities (site_id, species_id, group_name, quantity_planted, date_planted, notes, created_by) VALUES
  (1, 1, 'Sta. Lumina National High School', 100, '2026-08-01', 'First planting of the season.', 2),
  (2, 2, 'Green Youth Club', 80,  '2026-08-15', NULL, 2),
  (2, 3, 'Green Youth Club', 60,  '2026-08-15', 'Planted between the mahogany rows.', 2),
  (3, 4, 'Barangay Volunteers', 150, '2026-09-01', 'Planted at low tide.', 2);

INSERT INTO monitoring_visits (activity_id, visit_date, alive_count, notes, created_by) VALUES
  (1, '2026-08-15', 96, 'A few lost to flooding.', 2),
  (1, '2026-09-15', 91, NULL, 2),
  (1, '2026-10-15', 88, 'Growth looks healthy.', 2),
  (2, '2026-09-15', 74, NULL, 2),
  (2, '2026-10-15', 70, NULL, 2),
  (3, '2026-09-15', 55, NULL, 2),
  (4, '2026-09-15', 140, 'Strong survival so far.', 2),
  (4, '2026-10-15', 133, NULL, 2);

  
-- TEST RULES for Postman (the sample data above already passes every rule)
-- Logins: officer1 / officer@123, volunteer1 / volunteer@123
-- Rule 1  PASS: volunteer1 POST planting_activities.php -> 201
--         FAIL: not logged in, POST planting_activities.php -> 401
-- Rule 2  PASS: officer1 PUT planting_activities.php?id=2 -> 200
--         FAIL: volunteer1 DELETE planting_activities.php?id=2 -> 403
-- Rule 3  PASS: officer1 POST sites.php -> 201
--         FAIL: volunteer1 POST sites.php -> 403
-- Rule 4  PASS: officer1 GET summary.php -> 200
--         FAIL: volunteer1 GET summary.php -> 403
-- Rule 5  PASS: POST monitoring_visits.php, activity 2, alive_count 70 -> 201
--         FAIL: alive_count 81 (planted 80) -> 409
-- Rule 6  PASS: PUT planting_activities.php?id=2, quantity 80 -> 200
--         FAIL: quantity 70 (highest alive recorded is 74) -> 409
-- Rule 7  PASS: logged in, GET planting_activities.php -> 200
--         FAIL: not logged in -> 401
