INSERT INTO alert_configurations (id, name, place, latitude, longitude, threshold_caution, threshold_danger, threshold_extreme, work_start, work_end, is_primary, created_at, updated_at)
VALUES ('starter-madrid', 'Centro de trabajo principal', 'Madrid, Comunidad de Madrid', 40.4168, -3.7038, 27, 32, 40, '07:00', '15:00', 1, 1763450000000, 1763450000000)
ON CONFLICT DO NOTHING;
