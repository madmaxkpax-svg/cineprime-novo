create index if not exists idx_cp_intelligence_admins_created_by
  on public.cineprime_intelligence_admins(created_by);
create index if not exists idx_cp_intelligence_evidence_source_id
  on public.cineprime_intelligence_evidence(source_id);
create index if not exists idx_cp_intelligence_items_created_by
  on public.cineprime_intelligence_items(created_by);
create index if not exists idx_cp_intelligence_items_published_by
  on public.cineprime_intelligence_items(published_by);
create index if not exists idx_cp_intelligence_items_reviewed_by
  on public.cineprime_intelligence_items(reviewed_by);
create index if not exists idx_cp_quality_findings_resolved_by
  on public.cineprime_quality_findings(resolved_by);
create index if not exists idx_cp_quality_findings_run_id
  on public.cineprime_quality_findings(run_id);
