-- ============================================================
-- 1. FUNCTIONS (drop first — they reference sequences)
-- ============================================================
DROP FUNCTION "GETSEQACTIONROLE";
DROP FUNCTION "GETSEQHISTORIQUE";
DROP FUNCTION "GETSEQUTILISATEUR";
DROP FUNCTION "GETSEQMENUD";
DROP FUNCTION "GETSEQPARAMCRYPT";
DROP FUNCTION "GET_SEQ_ANNULATIONUTILISATEUR";

-- ============================================================
-- 2. VIEWS
-- ============================================================
DROP VIEW "UTILISATEURVALIDE";
DROP VIEW "LISTECOLONNETABLE";

-- ============================================================
-- 3. SEQUENCES
-- ============================================================
DROP SEQUENCE "SEQHISTORIQUE";
DROP SEQUENCE "SEQ_ACTIONROLE";
DROP SEQUENCE "SEQ_MENUDYNAMIQUE";
DROP SEQUENCE "SEQ_UTILISATEUR";
DROP SEQUENCE "SEQ_PARAMCRYPT";
DROP SEQUENCE "SEQ_ANNULATIONUTILISATEUR";

-- ============================================================
-- 4. TABLES (drop children/legacy mirrors first, then base tables)
-- ============================================================
DROP TABLE "USERMENU1707";
DROP TABLE "MENUDYNAMIQUE2";
DROP TABLE "PARAMCRYPT";
DROP TABLE "ANNULATIONUTILISATEUR";
DROP TABLE "USERMENU";
DROP TABLE "UTILISATEUR";
DROP TABLE "MENUDYNAMIQUE";
DROP TABLE "ROLES";
DROP TABLE "HISTORIQUE";
DROP TABLE "ACTIONROLE";

COMMIT;