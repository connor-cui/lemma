CREATE TABLE `attempt` (
	`user_id` text NOT NULL,
	`attempt_key` text NOT NULL,
	`problem_id` text NOT NULL,
	`session_id` text,
	`seq` integer,
	`slot` text,
	`template_id` text,
	`pred_p` real,
	`sel_p` real,
	`source` text NOT NULL,
	`timing_mode` text NOT NULL,
	`time_ms` integer,
	`answered_at_ms` integer,
	`response` text,
	`outcome` text NOT NULL,
	`hints_used` integer DEFAULT 0 NOT NULL,
	`technique_hint` integer DEFAULT 0 NOT NULL,
	`solution_viewed_before` integer DEFAULT 0 NOT NULL,
	`saw_answer_first` integer DEFAULT 0 NOT NULL,
	`is_first` integer NOT NULL,
	`is_clean` integer NOT NULL,
	`self_error` text,
	`tech_vote` text,
	`arm` text,
	`scale_id` text NOT NULL,
	`model_version` text NOT NULL,
	`release_id` text NOT NULL,
	`client_ts` integer,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `attempt_key`),
	CONSTRAINT "slot_enum" CHECK("attempt"."slot" IN ('core','stretch','review','warmup','custom','exam','quick_log')),
	CONSTRAINT "source_enum" CHECK(source IN ('on_screen','pdf_viewer','exam_sheet','worksheet','web_pointer','self_report')),
	CONSTRAINT "timing_enum" CHECK(timing_mode IN ('visible_active','wall_clock','exam_total','none')),
	CONSTRAINT "outcome_enum" CHECK(outcome IN ('correct','wrong','omit','skip','timeout','revealed','too_hard','too_easy','abandoned','unavailable')),
	CONSTRAINT "self_error_enum" CHECK("attempt"."self_error" IN ('slip','misread','method','time','guess'))
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `beacon_batch` (
	`day` integer NOT NULL,
	`batch_id` text NOT NULL,
	`release_id` text NOT NULL,
	`payload_json` text NOT NULL,
	PRIMARY KEY(`day`, `batch_id`)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `bookmark` (
	`user_id` text NOT NULL,
	`problem_id` text NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `problem_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "note_len" CHECK(length("bookmark"."note") <= 500)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `content_flag` (
	`flag_key` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`problem_id` text NOT NULL,
	`kind` text NOT NULL,
	`note` text,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "kind_enum" CHECK("content_flag"."kind" IN ('wrong_key','render','diagram','typo','rights','broken_link','other')),
	CONSTRAINT "note_len" CHECK(length("content_flag"."note") <= 1000)
);
--> statement-breakpoint
CREATE TABLE `data_request_log` (
	`request_id` text PRIMARY KEY NOT NULL,
	`user_hash` text NOT NULL,
	`kind` text NOT NULL,
	`completed_at` integer NOT NULL,
	CONSTRAINT "kind_enum" CHECK("data_request_log"."kind" IN ('export','delete'))
);
--> statement-breakpoint
CREATE TABLE `deletion_queue` (
	`user_id` text PRIMARY KEY NOT NULL,
	`requested_at` integer NOT NULL,
	`purged_through` text,
	`done_at` integer
);
--> statement-breakpoint
CREATE TABLE `miss_note` (
	`user_id` text NOT NULL,
	`problem_id` text NOT NULL,
	`note` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `problem_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "note_len" CHECK(length("miss_note"."note") <= 140)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `override_event` (
	`user_id` text NOT NULL,
	`event_key` text NOT NULL,
	`kind` text NOT NULL,
	`problem_id` text,
	`tag_id` text,
	`template_id` text,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `event_key`),
	CONSTRAINT "kind_enum" CHECK("override_event"."kind" IN ('too_hard','too_easy','not_topic','remove_review','adaptive_off','adaptive_on','preset_change','level_reset','library_change','retry_toggle','reading_source_change'))
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `practice_session` (
	`user_id` text NOT NULL,
	`session_id` text NOT NULL,
	`kind` text NOT NULL,
	`spec_json` text NOT NULL,
	`timed` integer NOT NULL,
	`time_limit_s` integer,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`n_served` integer,
	`n_correct` integer,
	`score` real,
	PRIMARY KEY(`user_id`, `session_id`),
	CONSTRAINT "kind_enum" CHECK("practice_session"."kind" IN ('adaptive_on_screen','worksheet','custom','exam','review','warmup','quick_log'))
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `rate_bucket` (
	`bucket_key` text PRIMARY KEY NOT NULL,
	`tokens` real NOT NULL,
	`refilled_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_profile` (
	`user_id` text PRIMARY KEY NOT NULL,
	`age_attested_13plus` integer NOT NULL,
	`self_level` text,
	`goal_contest` text,
	`goal_target` text,
	`goal_date` text,
	`preset` text DEFAULT 'standard' NOT NULL,
	`explain_level` text DEFAULT 'full' NOT NULL,
	`adaptive_enabled` integer DEFAULT 1 NOT NULL,
	`show_difficulty_pre` integer DEFAULT 0 NOT NULL,
	`retry_before_reveal` integer DEFAULT 1 NOT NULL,
	`max_booklets` integer DEFAULT 2 NOT NULL,
	`shortcuts_enabled` integer DEFAULT 1 NOT NULL,
	`research_consent` integer DEFAULT 0 NOT NULL,
	`booklet_library_json` text,
	`reading_source_json` text,
	`created_at` integer NOT NULL,
	`last_active_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "age_13plus" CHECK("user_profile"."age_attested_13plus" = 1),
	CONSTRAINT "preset_enum" CHECK("user_profile"."preset" IN ('easier','standard','challenge')),
	CONSTRAINT "explain_enum" CHECK("user_profile"."explain_level" IN ('full','brief','off')),
	CONSTRAINT "max_booklets_enum" CHECK("user_profile"."max_booklets" IN (1,2,3))
);
--> statement-breakpoint
CREATE TABLE `user_state` (
	`user_id` text PRIMARY KEY NOT NULL,
	`model_version` text NOT NULL,
	`theta_json` text NOT NULL,
	`probs_blob` blob NOT NULL,
	`review_blob` blob NOT NULL,
	`recent_ts_json` text NOT NULL,
	`state_version` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
