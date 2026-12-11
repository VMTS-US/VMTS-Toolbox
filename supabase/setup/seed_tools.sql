-- VMTS Toolbox: starter list of tools and quick links (from Jake's list, 2026-12-08).
-- Run AFTER toolbox_schema.sql, in Supabase Dashboard -> SQL Editor.
--
-- Safe to re-run: rows that already exist (same slug) are left alone, so edits
-- made in /admin/tools are never overwritten.
--
-- Placeholders to check in /admin/tools:
--   * Descriptions are drafts written from each tool's name.
--   * Audiences use department group names ("Accounting", "IT", ...), which
--     seed_department_groups.sql sets up. "IT - Pricing Team" and "Property Management"
--     aren't real departments or groups: change who can see those tools in /admin/tools.

insert into public.tools (slug, name, description, url, kind, section, icon, network_only, audience_departments, sort_order)
values
  -- Quick links (everyone)
  ('the-reef',          'The REEF',                 'Company intranet: news, announcements and team sites.', 'https://vanmarckegroup.sharepoint.com/sites/TheREEF', 'link', 'Quick links', 'house', false, '{}', 10),
  ('hr-portal',         'HR Portal',                'Pay, time off, benefits and HR contacts.', 'https://vanmarckegroup.sharepoint.com/sites/TheREEF/SitePages/Human-Resources.aspx?csf=1&web=1&e=g0wq8j', 'link', 'Quick links', 'id-badge', false, '{}', 20),
  ('employee-handbook', 'Employee Handbook',        'Company policies and expectations (PDF).', 'https://vanmarckegroup.sharepoint.com/:b:/r/sites/IntranetTest/SiteAssets/Employee%20Handbook%202023.pdf?csf=1&web=1&e=gszn6W', 'link', 'Quick links', 'book', false, '{}', 30),
  ('it-helpdesk',       'IT Helpdesk',              'Submit and track IT help requests.', 'http://10.200.100.77:3000/it-helpdesk.html', 'link', 'Quick links', 'headset', true, '{}', 40),

  -- Everyone
  ('store-employee-directory', 'Store/Employee Directory', 'Find stores and employees, with contact details.', 'http://10.200.100.77:3000/Index.html', 'tool', 'Everyone', 'address-book', true, '{}', 10),
  ('project-management',       'Project Management Tool', 'Plan and track projects and tasks.', 'http://10.200.100.77:5186/', 'tool', 'Everyone', 'kanban', true, '{}', 20),

  -- Accounting
  ('accounting-request',     'Accounting Request',     'Send a request to the accounting team.', 'http://10.200.100.77:3000/accounting.html', 'tool', 'Accounting', 'receipt', true, '{Accounting}', 10),
  ('accounting-maintenance', 'Accounting Maintenance', 'Maintain accounting records and settings.', 'http://10.200.100.77:5187/', 'tool', 'Accounting', 'calculator', true, '{Accounting}', 20),

  -- Marketing
  ('vmts-survey-admin', 'VMTS Survey Admin', 'Create and manage VMTS surveys.', 'https://vmts-survey.netlify.app/', 'tool', 'Marketing', 'clipboard-text', false, '{Marketing}', 10),
  ('vmts-events',       'VMTS Events',       'Manage VMTS events.', 'https://vmtsevents.netlify.app/', 'tool', 'Marketing', 'calendar', false, '{Marketing}', 20),
  ('google-analytics',  'Google Analytics',  'Website traffic and marketing reports.', 'http://10.200.100.77:3000/marketing/', 'tool', 'Marketing', 'chart-line', true, '{Marketing}', 30),

  -- Property Management
  ('property-management', 'Property Management', 'Buildings, leases and facility details.', 'http://10.200.100.77:3000/property.html', 'tool', 'Property Management', 'buildings', true, '{"Property Management"}', 10),

  -- Purchasing
  ('po-deletion',             'PO Deletion',             'Remove purchase orders.', 'http://10.200.100.77:5184/', 'tool', 'Purchasing', 'file-x', true, '{Purchasing}', 10),
  ('receiving-priority-list', 'Receiving Priority List', 'See which incoming orders to receive first.', 'http://10.200.100.77:5185/', 'tool', 'Purchasing', 'truck', true, '{Purchasing}', 20),

  -- IT - Pricing Team
  ('pricing-matrix', 'Pricing Matrix', 'Look up the pricing matrix.', 'http://10.200.100.77:3000/Pricing-Matrix-All.html', 'tool', 'IT - Pricing Team', 'tag', true, '{"IT - Pricing Team"}', 10),
  ('ace-pricing',    'ACE Pricing',    'ACE pricing lookups and updates.', 'http://10.200.100.77:3000/ace-pricing', 'tool', 'IT - Pricing Team', 'currency-dollar', true, '{"IT - Pricing Team"}', 20),

  -- IT
  ('sap-lookup',               'SAP Roles / TCode Lookup', 'Look up SAP roles and transaction codes.', 'http://10.200.100.77:3000/sap-lookup.html', 'tool', 'IT', 'key', true, '{IT}', 10),
  ('employee-admin',           'Employee Admin',           'Manage employee records.', 'http://10.200.100.77:3000/employee-admin.html', 'tool', 'IT', 'user-gear', true, '{IT}', 20),
  ('store-emergency-contacts', 'Store Emergency Contacts', 'Emergency contacts for every store.', 'http://10.200.100.77:3000/emg-contacts.html', 'tool', 'IT', 'siren', true, '{IT}', 30),
  ('server-automations',       'Server Automations',       'Run and monitor scheduled server jobs.', 'http://10.200.100.77:3000/automations.html', 'tool', 'IT', 'robot', true, '{IT}', 40),
  ('sop-creation-tool',        'SOP Creation Tool',        'Write and publish standard operating procedures.', 'http://10.200.100.77:4321/', 'tool', 'IT', 'file-text', true, '{IT}', 50),
  ('oms-task-creation',        'OMS+ Task Creation',       'Create tasks in OMS+.', 'http://10.200.100.77:5190/', 'tool', 'IT', 'list-checks', true, '{IT}', 60),
  ('material-maintenance',     'Material Maintenance',     'Maintain material master data.', 'http://10.200.100.77:5182/', 'tool', 'IT', 'cube', true, '{IT}', 70),
  ('bin-locator',              'Bin Locator',              'Find which bin a product is stored in.', 'http://10.200.100.77:5183/', 'tool', 'IT', 'map-pin', true, '{IT}', 80),
  ('it-server-watcher',        'IT - Server Watcher',      'Live status of company servers.', 'http://10.200.100.77:3002/', 'tool', 'IT', 'heartbeat', true, '{IT}', 90),
  ('sap-file-downloader',      'SAP File Downloader',      'Download files exported from SAP.', 'http://10.200.100.77:5180/', 'tool', 'IT', 'download', true, '{IT}', 100)
on conflict (slug) do nothing;
