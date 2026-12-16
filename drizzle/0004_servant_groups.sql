CREATE TABLE "servant_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_am" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "servant_profile" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "servant_profile" ADD CONSTRAINT "servant_profile_group_id_servant_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."servant_group"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
INSERT INTO "servant_group" ("name", "name_am", "sort_order") VALUES ('Merigetas', 'መሪጌቶች', 1), ('Priests', 'ካህናት', 2), ('Deacons', 'ዲያቆናት', 3), ('Sunday school servants', 'የሰንበት ትምህርት ቤት አገልጋዮች', 4);
--> statement-breakpoint
-- Servants who are already there: their group follows the title in front of the name.
UPDATE "servant_profile" p SET "group_id" = g."id" FROM "servant_group" g WHERE g."sort_order" = CASE WHEN p."name" ILIKE 'Merigeta %' THEN 1 WHEN p."name" ~* '^(Kesis|Abba|Father|Melake|Like) ' THEN 2 WHEN p."name" ILIKE 'Deacon %' THEN 3 ELSE 4 END;
