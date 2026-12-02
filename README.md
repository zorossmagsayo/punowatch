## My system: PunoWatch: Seedling Survival Monitor

**Developer:** Zoross Magsayo (BSIT-3D)

### The problem in my own words
In Sta. Lumina, schools and groups plant many seedlings every year, but nobody checks how many survive. The environment office only counts what was planted. PunoWatch lets volunteers record plantings and come back to record how many are still alive, so officials can see real survival rates.

### Roles
| Role | What they can do |
| --- | --- |
| Volunteer | Add planting activities and monitoring visits (with photos). Can view them, but cannot edit or delete. |
| Environment Officer | Everything a volunteer can do, plus edit and delete planting activities and monitoring visits, manage sites and species, and view survival ranking. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, name, password_hash, role (volunteer or officer), created_at |
| sites | id, name, location, description, created_at |
| species | id, common_name, scientific_name, created_at |
| planting_activities | id, site_id, species_id, group_name, quantity_planted, date_planted, photo_path, notes, created_by, created_at |
| monitoring_visits | id, activity_id, visit_date, alive_count, photo_path, notes, created_by, created_at |

### Key feature
The system works out the survival rate for each site and species, using the latest monitoring visit of each planting activity. It also stops anyone from entering more alive seedlings than were planted. PHP does this check, not React, because the browser can be tampered with.

### Rules (who can do what)
1. Volunteers can add planting activities and monitoring visits.
2. Only the Environment Officer can edit or delete planting activities and monitoring visits.
3. Only the Environment Officer can add, edit, or delete sites and species.
4. Only the Environment Officer can view survival ranking.
5. Alive count can never be higher than the quantity planted.
6. Planted quantity can never be lowered below an alive count already recorded.
7. Every PHP endpoint except login and health checks that the user is logged in and has the right role.

### Demo logins
- officer1 / officer@123
- volunteer1 / volunteer@123 
