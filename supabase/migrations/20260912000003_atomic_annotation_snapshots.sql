-- A snapshot is written as one transaction and checked against the revision
-- observed by the editor. Older clients must not bypass this protocol.
alter table public.documents
  add column if not exists annotations_revision bigint not null default 0;

create or replace function public.save_annotation_snapshot(
  p_document_id uuid,
  p_expected_revision bigint,
  p_annotations jsonb
) returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_revision bigint;
  next_revision bigint;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select d.annotations_revision into current_revision
  from public.documents d
  where d.id = p_document_id and d.owner_id = auth.uid()
  for update;
  if not found then
    raise exception 'Document not found' using errcode = '42501';
  end if;
  if p_expected_revision is null or current_revision <> p_expected_revision then
    raise exception 'CLASSBOARD_CONFLICT: this document was changed elsewhere' using errcode = 'P0001';
  end if;
  if p_annotations is null or jsonb_typeof(p_annotations) <> 'array' then
    raise exception 'Invalid annotation snapshot' using errcode = '22023';
  end if;
  if jsonb_array_length(p_annotations) < 1 or jsonb_array_length(p_annotations) > 100000 then
    raise exception 'Invalid annotation snapshot size' using errcode = '22023';
  end if;

  -- Both operations and the revision update commit or roll back together.
  delete from public.annotations where document_id = p_document_id;
  insert into public.annotations (id, document_id, page_number, schema_version, annotation, updated_at)
  select (entry->>'id')::uuid, p_document_id, (entry->>'page_number')::integer,
         1, entry->'annotation', coalesce((entry->>'updated_at')::timestamptz, now())
  from jsonb_array_elements(p_annotations) as entry;

  update public.documents
  set annotations_revision = current_revision + 1, updated_at = now()
  where id = p_document_id
  returning annotations_revision into next_revision;
  return next_revision;
end;
$$;

revoke all on function public.save_annotation_snapshot(uuid, bigint, jsonb) from public, anon;
grant execute on function public.save_annotation_snapshot(uuid, bigint, jsonb) to authenticated;
-- Direct writes bypass version checks; reads and document deletion remain allowed.
revoke insert, update, delete on public.annotations from public, anon, authenticated;
