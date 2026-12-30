-- Row level security decides which rows a user may change, not which columns.
-- Without this, signed-in users could raise their own plan and storage limit.

REVOKE INSERT, UPDATE ON user_profiles FROM authenticated;
GRANT INSERT (id, email, display_name, avatar_url) ON user_profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url) ON user_profiles TO authenticated;

REVOKE INSERT, UPDATE ON teams FROM authenticated;
GRANT INSERT (id, name, description, avatar_url, owner_id) ON teams TO authenticated;
GRANT UPDATE (name, description, avatar_url) ON teams TO authenticated;
