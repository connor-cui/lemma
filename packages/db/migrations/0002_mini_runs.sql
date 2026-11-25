CREATE TABLE `mini_run` (
	`day` text NOT NULL,
	`level` text NOT NULL,
	`id` text NOT NULL,
	`ids` text NOT NULL,
	`started_at` integer NOT NULL,
	`submitted_at` integer,
	`score` integer,
	`ms` integer,
	`nickname` text,
	`ranked` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `level`, `id`)
) WITHOUT ROWID;
