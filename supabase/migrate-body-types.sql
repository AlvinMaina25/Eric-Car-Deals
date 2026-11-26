-- Body types changed to: Saloon, Hatchback, SUV, Station Wagon.
-- Move existing listings onto the new names. Review/adjust afterwards in Admin > Edit.
update public.cars set body_type = 'Saloon'
where body_type in ('Sedan', 'Coupe', 'Convertible', 'Grand Tourer');
