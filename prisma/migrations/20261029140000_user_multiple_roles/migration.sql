CREATE TABLE "user_roles" (
    "userId" INTEGER NOT NULL,
    "role" "Role" NOT NULL,
    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("userId", "role")
);

INSERT INTO "user_roles" ("userId", "role")
SELECT "id", "role" FROM "users";

CREATE INDEX "user_roles_role_idx" ON "user_roles"("role");
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "users" DROP COLUMN "role";
