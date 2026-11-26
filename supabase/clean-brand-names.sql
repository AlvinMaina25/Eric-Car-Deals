-- One-off tidy-up of brand spellings already in the database.
-- Review the SELECT first, then run the UPDATEs.

-- See what brands exist now:
select make, count(*) from public.cars group by make order by lower(make);

update public.cars set make = 'Mercedes-Benz' where lower(regexp_replace(make, '[^a-zA-Z0-9]', '', 'g')) = 'mercedesbenz';
update public.cars set make = 'Land Rover'    where lower(regexp_replace(make, '[^a-zA-Z0-9]', '', 'g')) = 'landrover';
update public.cars set make = 'Range Rover'   where lower(regexp_replace(make, '[^a-zA-Z0-9]', '', 'g')) = 'rangerover';
update public.cars set make = 'Volkswagen'    where lower(regexp_replace(make, '[^a-zA-Z0-9]', '', 'g')) in ('volkswagen', 'vw');

-- Trim spaces and fix capitalisation for everything else (e.g. "toyota" -> "Toyota"),
-- keeping the all-caps brands as they should be.
update public.cars set make = initcap(btrim(regexp_replace(make, '\s+', ' ', 'g')))
where make not in ('BMW', 'BYD', 'Mercedes-Benz', 'Land Rover', 'Range Rover', 'Volkswagen');
update public.cars set make = upper(make) where lower(make) in ('bmw', 'byd');
