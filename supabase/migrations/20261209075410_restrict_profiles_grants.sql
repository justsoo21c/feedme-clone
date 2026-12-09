-- Default privileges already grant table-wide access, so a column-level GRANT
-- alone does not narrow anything. Reset, then grant only what owners need.
revoke all on public.profiles from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
