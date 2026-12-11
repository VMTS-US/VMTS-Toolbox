-- VMTS Toolbox: starter department groups (from the Microsoft 365 department list, 2026-12-11).
-- Run AFTER toolbox_schema.sql, in Supabase Dashboard -> SQL Editor.
--
-- Safe to re-run: groups that already exist (same name) are left alone, so edits
-- made in /admin/departments are never overwritten.

insert into public.department_groups (name, match_prefix, departments)
values
  -- Every store is "TEC <name>". Blue Diamond is a store missing the prefix.
  ('Stores',                 'TEC', '{"Blue Diamond"}'),
  ('IT',                     null,  '{"IT","IT USA","ECommerce Overhead US"}'),
  ('HR',                     null,  '{"HRM USA"}'),
  ('Accounting',             null,  '{"Accounting US"}'),
  ('Purchasing',             null,  '{"Purchasing"}'),
  ('Marketing',              null,  '{"Marketing","Merchandising","Data Analytics US"}'),
  ('Warehouse and Trucking', null,  '{"Warehousing Phoenix","Trucking Phoenix","Trucking Dallas"}'),
  ('Sales',                  null,  '{"Sales Overhead","Sales OVH Vegas","Dallas Area","Las Vegas Area","Las Vegas 2","East PHX 1","East PHX 2","West PHX 1","West PHX 2"}'),
  ('iFilter',                null,  '{"IFILTER"}'),
  -- The admin team (General Overhead), not Toolbox admins: that's the role on /admin/users.
  ('Admin',                  null,  '{"General Overhead"}'),
  ('ACE',                    null,  '{"ACE OVH"}')
on conflict do nothing;
