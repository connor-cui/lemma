// Content and ML store DDL: blueprint Appendix A.1, with these M1 changes (see
// docs/m1/deviations-content.md):
//  - problem.problem_id follows CONTRACTS.md ('amc10-2023a-14', 'o-0001') instead of 'p_' + base32.
//  - diagram.source_kind also allows 'svg' (hand-authored originals, CONTRACTS "source: svg").
//  - answer_key.key_source_grade also allows 'placeholder' (fixtures only, C11) and 'author'
//    (Tier O keys come from the author's YAML, not from a booklet).
//  - M2: contest also allows 'imo'; variant 'z' (synthetic fixtures); basis 'user_decision';
//    key_source_grade 'aops_import'; problem.tier 'C'.

export const CONTENT_DDL = `
CREATE TABLE contest_exam (
  exam_id       TEXT PRIMARY KEY,
  contest       TEXT NOT NULL CHECK (contest IN ('ajhsme','amc8','ahsme','amc10','amc12','aime','usajmo','usamo','imo','hmmt','pumac','smt','bmt','cmimc','cmm','cmwmc','dmm','mmaths','gim','original')),
  year INTEGER,
  variant       TEXT NOT NULL DEFAULT '' CHECK (variant IN ('','a','b','fa','fb','i','ii','z','p')),
  n_problems    INTEGER NOT NULL,
  time_limit_s  INTEGER,
  scoring_rule  TEXT NOT NULL CHECK (scoring_rule IN ('amc8_1_0','amc_6_1.5_0','aime_1_0','proof_7','none'))
);
CREATE TABLE exam_link (
  exam_id TEXT PRIMARY KEY REFERENCES contest_exam(exam_id),
  aops_exam_slug TEXT,
  aops_problem_tpl TEXT,
  live_exam_path TEXT,
  live_problem_tpl TEXT,
  link_verified_by TEXT, link_verified_at TEXT
);
CREATE TABLE problem (
  problem_id    TEXT PRIMARY KEY,
  problem_idx   INTEGER NOT NULL UNIQUE,
  origin        TEXT NOT NULL CHECK (origin IN ('maa','original')),
  tier          TEXT NOT NULL CHECK (tier IN ('B','M','O','C')),
  answer_format TEXT NOT NULL CHECK (answer_format IN ('mc5','int_0_999','proof','int','expr','open')),
  slug          TEXT NOT NULL UNIQUE,
  has_diagram   INTEGER NOT NULL DEFAULT 0,
  primer_of     TEXT,
  published     INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);
CREATE TABLE problem_slot (
  exam_id TEXT NOT NULL REFERENCES contest_exam(exam_id),
  number  INTEGER NOT NULL,
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  PRIMARY KEY (exam_id, number)
);
CREATE INDEX problem_slot_problem ON problem_slot(problem_id);

CREATE TABLE rights_grant (
  rights_id TEXT PRIMARY KEY, holder TEXT NOT NULL,
  basis TEXT NOT NULL CHECK (basis IN ('fact','maa_written_permission','own_cc_by_sa','contributor_cla','other_written','user_decision')),
  scope_json TEXT NOT NULL,
  document_ref TEXT, attribution_tpl TEXT NOT NULL,
  granted_at TEXT, expires_at TEXT, revoked_at TEXT
);
CREATE TABLE problem_rights (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  layer TEXT NOT NULL CHECK (layer IN ('metadata','statement','choices','diagram','solution','hint')),
  rights_id TEXT NOT NULL REFERENCES rights_grant(rights_id),
  PRIMARY KEY (problem_id, layer)
);

CREATE TABLE source_record (
  source_id TEXT PRIMARY KEY,
  problem_id TEXT REFERENCES problem(problem_id),
  source_kind TEXT NOT NULL CHECK (source_kind IN ('maa_official_pdf','maa_supplied_file','official_key_page',
               'author_yaml','dataset_answer_column','aops_key_page_read','maa_item_stats','e2h_numeric')),
  retrieved_from TEXT NOT NULL, retrieved_at TEXT NOT NULL,
  payload_path TEXT NOT NULL, sha256 TEXT NOT NULL,
  rights_id TEXT REFERENCES rights_grant(rights_id), notes TEXT
);
CREATE TRIGGER source_record_immutable BEFORE UPDATE ON source_record BEGIN SELECT RAISE(ABORT,'immutable'); END;

CREATE TABLE problem_content (
  content_id TEXT PRIMARY KEY,
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  version INTEGER NOT NULL,
  derived_from TEXT NOT NULL REFERENCES source_record(source_id),
  transcription_json TEXT,
  processed_src TEXT NOT NULL, choices_json TEXT, transforms_json TEXT NOT NULL,
  macros_version TEXT NOT NULL, renderer TEXT NOT NULL,
  statement_html TEXT, choices_html_json TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','checked','approved','withdrawn')),
  created_at TEXT NOT NULL, UNIQUE (problem_id, version)
);
CREATE TABLE answer_key (
  problem_id TEXT PRIMARY KEY REFERENCES problem(problem_id),
  answer_letter TEXT CHECK (answer_letter IN ('A','B','C','D','E')),
  answer_int INTEGER CHECK (answer_int BETWEEN 0 AND 999),
  accepted_alt_json TEXT,
  key_source_grade TEXT NOT NULL CHECK (key_source_grade IN ('official_booklet','official_key_page','secondary_agreed','placeholder','author','aops_import')),
  primary_source_id TEXT NOT NULL REFERENCES source_record(source_id),
  second_source_id TEXT REFERENCES source_record(source_id),
  entered_by TEXT NOT NULL, verified_by TEXT NOT NULL, verified_at TEXT NOT NULL,
  CHECK ((answer_letter IS NULL) <> (answer_int IS NULL)),
  CHECK (key_source_grade <> 'secondary_agreed' OR second_source_id IS NOT NULL)
);
CREATE TABLE solution (
  solution_id TEXT PRIMARY KEY, problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  level INTEGER NOT NULL CHECK (level IN (1,2,3)), author TEXT NOT NULL, licence TEXT NOT NULL,
  src TEXT NOT NULL, html TEXT, version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','approved','withdrawn'))
);
CREATE TABLE original_meta (
  problem_id TEXT PRIMARY KEY REFERENCES problem(problem_id),
  program TEXT NOT NULL CHECK (program IN ('on_ramp','primer')),
  primer_role TEXT CHECK (primer_role IN ('core','stretch','transfer')),
  intended_band TEXT NOT NULL, author TEXT NOT NULL, blind_solver TEXT, blind_match INTEGER,
  drafted_by TEXT NOT NULL DEFAULT 'human' CHECK (drafted_by IN ('human','llm')),
  authoring_minutes INTEGER
);

CREATE TABLE diagram (
  diagram_id TEXT PRIMARY KEY,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('pdf_vector','pdf_raster','maa_file','asy','tikz','svg')),
  source_code TEXT, source_sha256 TEXT,
  original_asset_sha256 TEXT NOT NULL, original_mime TEXT NOT NULL,
  original_w INTEGER, original_h INTEGER, original_dpi INTEGER, retrieved_from TEXT NOT NULL,
  natural_width_pt REAL, min_label_pt REAL,
  not_to_scale INTEGER, not_to_scale_evidence TEXT,
  alt_text TEXT, long_description TEXT, alt_author TEXT, alt_reviewed_by TEXT, alt_gives_away_answer INTEGER,
  display_asset_sha256 TEXT,
  validation_status TEXT NOT NULL CHECK (validation_status IN ('unreviewed','auto_pass','auto_fail','human_approved','rejected')),
  rights_id TEXT REFERENCES rights_grant(rights_id)
);
CREATE TABLE diagram_asset (
  asset_sha256 TEXT PRIMARY KEY, diagram_id TEXT NOT NULL REFERENCES diagram(diagram_id),
  mime TEXT NOT NULL, width INTEGER, height INTEGER, viewbox TEXT,
  variant TEXT NOT NULL DEFAULT 'default' CHECK (variant IN ('default','narrow')),
  method TEXT NOT NULL CHECK (method IN ('original','compiled','extracted','human_redrawn')),
  toolchain_json TEXT, derived_from TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE problem_diagram (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  diagram_id TEXT NOT NULL REFERENCES diagram(diagram_id),
  role TEXT NOT NULL CHECK (role IN ('statement','choice_A','choice_B','choice_C','choice_D','choice_E','solution_1','solution_2','solution_3')),
  ord INTEGER NOT NULL, anchor_token TEXT NOT NULL,
  PRIMARY KEY (problem_id, role, ord)
);

CREATE TABLE check_result (
  content_id TEXT NOT NULL,
  check_id TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('pass','warn','fail')),
  detail_json TEXT, ack_by TEXT, ack_note TEXT, run_at TEXT NOT NULL,
  PRIMARY KEY (content_id, check_id, run_at)
);
CREATE TABLE review_decision (
  decision_id TEXT PRIMARY KEY, content_id TEXT, diagram_id TEXT, reviewer TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approve','reject','send_back','use_original_raster')),
  checks_hash TEXT NOT NULL, note TEXT, decided_at TEXT NOT NULL
);

CREATE TABLE tag (
  tag_id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('domain','topic','technique')),
  parent_id TEXT REFERENCES tag(tag_id), name TEXT NOT NULL, definition TEXT NOT NULL, use_when TEXT,
  status TEXT NOT NULL CHECK (status IN ('active','merged','retired')), merged_into TEXT REFERENCES tag(tag_id)
);
CREATE TABLE problem_tag (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), tag_id TEXT NOT NULL REFERENCES tag(tag_id),
  role TEXT NOT NULL CHECK (role IN ('primary','secondary')),
  tagger TEXT NOT NULL, tagged_at TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
  double_tag_sample TEXT CHECK (double_tag_sample IN ('random','targeted')),
  PRIMARY KEY (problem_id, tag_id, tagger)
);
CREATE TABLE tag_candidate (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), tag_id TEXT NOT NULL REFERENCES tag(tag_id),
  votes INTEGER NOT NULL, other_votes INTEGER NOT NULL DEFAULT 0,
  first_seen TEXT NOT NULL, last_seen TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','confirmed','rejected')),
  decided_by TEXT, decided_at TEXT,
  PRIMARY KEY (problem_id, tag_id)
);
CREATE TABLE tag_soft_prereq (from_tag TEXT, to_tag TEXT, author TEXT, PRIMARY KEY (from_tag, to_tag));

CREATE TABLE scale_version (
  scale_id TEXT PRIMARY KEY,
  ref_population TEXT NOT NULL,
  alpha REAL, beta REAL,
  anchors_json TEXT NOT NULL,
  frozen_at TEXT
);
CREATE TABLE population_offset (
  scale_id TEXT NOT NULL REFERENCES scale_version(scale_id), run_id TEXT NOT NULL,
  population TEXT NOT NULL CHECK (population IN ('amc8','amc10','amc12','aime')),
  mu REAL NOT NULL, mu_sd REAL NOT NULL, sigma_pop REAL,
  PRIMARY KEY (scale_id, run_id, population)
);
CREATE TABLE difficulty_observation (
  obs_id TEXT PRIMARY KEY, problem_id TEXT NOT NULL REFERENCES problem(problem_id),
  source TEXT NOT NULL CHECK (source IN ('maa_pct_correct','e2h_amc','aops_position_group','author_estimate',
          'site_on_screen','site_pdf_viewer','site_exam_sheet','site_worksheet','site_web_pointer','site_beacon',
          'mohs','expert_pairwise')),
  value REAL NOT NULL, n INTEGER, n_answered INTEGER, omit_rate REAL, population TEXT, year INTEGER,
  provenance TEXT NOT NULL, licence_note TEXT
);
CREATE TABLE model_run (
  run_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('base_fit','item_refit','joint_validation','sensitivity','learner_replay')),
  fit_method TEXT NOT NULL CHECK (fit_method IN ('nuts','laplace','advi','position_prior')),
  code_commit TEXT NOT NULL, data_snapshot TEXT NOT NULL, params_json TEXT NOT NULL, metrics_json TEXT,
  scale_id TEXT REFERENCES scale_version(scale_id), created_at TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE difficulty_estimate (
  problem_id TEXT NOT NULL REFERENCES problem(problem_id), run_id TEXT NOT NULL REFERENCES model_run(run_id),
  b_mean REAL NOT NULL, b_sd REAL NOT NULL, guess_c REAL NOT NULL,
  d_display REAL NOT NULL, d_sd REAL NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('prior_only','provisional','calibrated')),
  n_clean INTEGER NOT NULL, has_official INTEGER NOT NULL, anchor_eligible INTEGER NOT NULL DEFAULT 0,
  flags_json TEXT,
  PRIMARY KEY (problem_id, run_id)
);
`;
