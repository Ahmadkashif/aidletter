-- When somebody first confirmed a letter. The student has the mark too, because deleting a student takes the letters along.
-- The mark stays when the letter is opened again. Only an owner can delete what has it.
alter table student add column finished_at text;
alter table offer add column finished_at text;
create trigger offer_checked after update of checked_at on offer when new.checked_at is not null begin
  update offer set finished_at = coalesce(finished_at, new.checked_at) where id = new.id;
  update student set finished_at = coalesce(finished_at, new.checked_at) where id = new.student_id;
end;
create trigger offer_added after insert on offer when new.checked_at is not null begin
  update offer set finished_at = new.checked_at where id = new.id;
  update student set finished_at = coalesce(finished_at, new.checked_at) where id = new.student_id;
end;

-- A letter as somebody confirmed it, kept when it is changed or opened again. It goes with the letter and the student.
create table confirmed_offer (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  offer_id text not null references offer(id) on delete cascade,
  college text not null,
  lines text not null,
  checked_at text not null,
  checked_by text not null,
  changed_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index confirmed_offer_offer on confirmed_offer (workspace_id, offer_id, created_at);

-- letters from before this change
update offer set checked_at = checked_at where checked_at is not null;
