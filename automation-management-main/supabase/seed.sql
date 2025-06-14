-- Supabase Seed SQL
-- This script seeds the template_folder and email_template tables

-- Insert folders (only if they don't exist)
INSERT INTO template_folder (name) 
SELECT 'System'
WHERE NOT EXISTS (SELECT 1 FROM template_folder WHERE name = 'System');

INSERT INTO template_folder (name) 
SELECT 'Marketing'
WHERE NOT EXISTS (SELECT 1 FROM template_folder WHERE name = 'Marketing');

INSERT INTO template_folder (name) 
SELECT 'Custom'
WHERE NOT EXISTS (SELECT 1 FROM template_folder WHERE name = 'Custom');

-- Insert email templates (only if they don't exist)
INSERT INTO email_template (name, description, folderer_id, default_content, is_system)
SELECT 
  'Welcome Email',
  'Sent after user signs up',
  (SELECT id FROM template_folder WHERE name = 'System'),
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1},"content":[{"type":"text","text":"Welcome to Our Service!"}]},{"type":"paragraph","content":[{"type":"text","text":"Hi {{firstName}},"}]},{"type":"paragraph","content":[{"type":"text","text":"Thanks for signing up. We''re excited to have you on board. Let us know if you need anything."}]},{"type":"paragraph","content":[{"type":"text","text":"— The Team"}]}]}',
  true
WHERE NOT EXISTS (SELECT 1 FROM email_template WHERE name = 'Welcome Email');

INSERT INTO email_template (name, description, folderer_id, default_content, is_system)
SELECT 
  'Password Reset',
  'Instructions to reset password',
  (SELECT id FROM template_folder WHERE name = 'System'),
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1},"content":[{"type":"text","text":"Reset Your Password"}]},{"type":"paragraph","content":[{"type":"text","text":"Click the button below to reset your password. This link is valid for 30 minutes."}]},{"type":"paragraph","content":[{"type":"text","text":"{{resetLink}}","marks":[{"type":"link","attrs":{"href":"{{resetLink}}"}}]}]}]}',
  true
WHERE NOT EXISTS (SELECT 1 FROM email_template WHERE name = 'Password Reset');

INSERT INTO email_template (name, description, folderer_id, default_content, is_system)
SELECT 
  'Order Confirmation',
  'Sent after purchase is complete',
  (SELECT id FROM template_folder WHERE name = 'System'),
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1},"content":[{"type":"text","text":"Your Order is Confirmed"}]},{"type":"paragraph","content":[{"type":"text","text":"Hi {{firstName}}, your order #{{orderId}} has been confirmed. We''ll notify you when it ships."}]},{"type":"paragraph","content":[{"type":"text","text":"Thanks for shopping with us!"}]}]}',
  true
WHERE NOT EXISTS (SELECT 1 FROM email_template WHERE name = 'Order Confirmation');

INSERT INTO email_template (name, description, folderer_id, default_content, is_system)
SELECT 
  'Newsletter – Monthly',
  'Marketing email for monthly news',
  (SELECT id FROM template_folder WHERE name = 'Marketing'),
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Monthly Newsletter - {{month}}"}]},{"type":"paragraph","content":[{"type":"text","text":"Here''s what we''ve been up to this month at {{companyName}}."}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Feature release: XYZ"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"New blog: How to improve performance"}]}]}]}]}',
  true
WHERE NOT EXISTS (SELECT 1 FROM email_template WHERE name = 'Newsletter – Monthly');