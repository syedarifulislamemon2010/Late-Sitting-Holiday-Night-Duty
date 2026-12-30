ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "fileNoBn" text;--> statement-breakpoint
UPDATE "Employee"
SET "fileNoBn" = translate(
  regexp_replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(
                regexp_replace(
                  regexp_replace(
                    regexp_replace(
                      regexp_replace(
                        regexp_replace(
                          regexp_replace(
                            regexp_replace(
                              regexp_replace(
                                trim("fileNo"),
                                '\ySSPO\y', 'এসএসপিও', 'gi'
                              ),
                              '\ySNPO\y', 'এসএনপিও', 'gi'
                            ),
                            '\ySPO\y', 'এসপিও', 'gi'
                          ),
                          '\yPO\y', 'পিও', 'gi'
                        ),
                        '\ySEO\y', 'এসইও', 'gi'
                      ),
                      '\yDGM\y', 'ডিজিএম', 'gi'
                    ),
                    '\yAGM\y', 'এজিএম', 'gi'
                  ),
                  '\yGM\y', 'জিএম', 'gi'
                ),
                '\ySO\y', 'এসও', 'gi'
              ),
              '\yEO\y', 'ইও', 'gi'
            ),
            '\yO(?=\s*[-(])', 'ও', 'gi'
          ),
          '\yCom\y', 'কম', 'gi'
        ),
        '\yGen\y', 'জেন', 'gi'
      ),
      '\yTech\y', 'টেক', 'gi'
    ),
    '\yIT\y', 'আইটি', 'gi'
  ),
  '0123456789',
  '০১২৩৪৫৬৭৮৯'
)
WHERE "fileNo" IS NOT NULL
  AND trim("fileNo") <> ''
  AND ("fileNoBn" IS NULL OR trim("fileNoBn") = '');
