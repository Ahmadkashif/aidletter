create table student (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  -- A first name or a nickname. We ask for nothing that identifies the student.
  name text not null,
  note text not null default '',
  -- Members see only the students given to them.
  adviser_id text references user(id) on delete set null,
  -- The year of college the letters are for: 1 to 4.
  year integer not null default 1 check (year between 1 and 4),
  independent integer not null default 0,
  living text not null default 'campus' check (living in ('campus', 'home')),
  lang text not null default 'en' check (lang in ('en', 'es')),
  chosen_id text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index student_workspace on student (workspace_id, name);

-- One college's aid offer. The letter itself is never sent here, only the lines the adviser kept.
create table offer (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  student_id text not null references student(id) on delete cascade,
  college text not null,
  lines text not null default '[]',
  -- Set when a person has gone through every line.
  checked_at text,
  checked_by text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index offer_student on offer (student_id, created_at);
