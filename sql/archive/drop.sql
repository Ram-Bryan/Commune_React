-- ============================================================================
-- PROJET COMMUNE — Suppression totale (wipe)
-- Ordre : vues → index → tables (avec CASCADE CONSTRAINTS) → séquences → fonctions
-- Les tables APJ partagées (UTILISATEUR, ROLES, MENUDYNAMIQUE, etc.) ne sont PAS
-- supprimées : seules les tables propres au projet CommunE le sont.
-- ============================================================================

-- ============================================================================
-- 1. VUES (dans l'ordre inverse des dépendances entre vues)
-- ============================================================================
-- Les vues qui dépendent d'autres vues doivent être supprimées en premier.
-- PERSONNE_LIB est utilisée par FAMILLE_LIB ; RESIDENCE_ACTUELLE par PERSONNE_LIB.

DROP VIEW FAMILLE_LIB;
DROP VIEW ACTE_PERSONNE_LIB;
DROP VIEW RESIDENCE_LIB;
DROP VIEW PERSONNE_LIB;
DROP VIEW RESIDENCE_ACTUELLE;
DROP VIEW LOGEMENT_LIB;
DROP VIEW FOKONTANY_LIB;
DROP VIEW COMMUNE_LIB;
DROP VIEW ACTE_LIB;
DROP VIEW RECETTE_ACTE;
DROP VIEW DASHBOARD_LIB;
DROP VIEW ACTE_STATUT;
-- NOTE : UTILISATEURVALIDE n'est pas supprimée car elle appartient au schéma
-- APJ partagé (UTILISATEUR / ROLES / ANNULATIONUTILISATEUR restent en place).

-- ============================================================================
-- 2. INDEX CUSTOM (les index PK sont supprimés avec les tables)
-- ============================================================================
DROP INDEX MARIAGE_OUVERT1_UK;
DROP INDEX MARIAGE_OUVERT2_UK;
DROP INDEX FOKONTANY_COM_IDX;
DROP INDEX LOGEMENT_FOK_IDX;
DROP INDEX PERSONNE_PERE_IDX;
DROP INDEX PERSONNE_MERE_IDX;
DROP INDEX ACTE_DEMANDEUR_IDX;
DROP INDEX ACTE_TYPE_IDX;
DROP INDEX ACTE_COMMUNE_DT_IDX;
DROP INDEX ACTEPERS_PERS_IDX;
DROP INDEX RESID_LOG_IDX;
DROP INDEX MARIAGE_C1_IDX;
DROP INDEX MARIAGE_C2_IDX;

-- ============================================================================
-- 3. TABLES PROJET COMMUNE (CASCADE CONSTRAINTS : supprime aussi les FK qui
--    pointent vers la table, ce qui rend l'ordre des DROP non bloquant)
-- ============================================================================

-- 3.1 Feuilles / enfants (aucune autre table ne dépend d'elles)
DROP TABLE ACTE_PERSONNE   CASCADE CONSTRAINTS;
DROP TABLE RESIDENCE       CASCADE CONSTRAINTS;
DROP TABLE MARIAGE         CASCADE CONSTRAINTS;

-- 3.2 ACTE dépend de TYPE_ACTE, COMMUNE, PERSONNE, LOGEMENT, ACTE (self)
DROP TABLE ACTE            CASCADE CONSTRAINTS;

-- 3.3 PERSONNE dépend de SEXE, PERSONNE (self)
DROP TABLE PERSONNE        CASCADE CONSTRAINTS;

-- 3.4 Tables de référence (TYPE_ACTE_CHAMP et TYPE_ACTE_NECESSAIRE
--     dépendent de TYPE_ACTE)
DROP TABLE TYPE_ACTE_CHAMP      CASCADE CONSTRAINTS;
DROP TABLE TYPE_ACTE_NECESSAIRE CASCADE CONSTRAINTS;
DROP TABLE TYPE_ACTE            CASCADE CONSTRAINTS;
DROP TABLE SEXE                 CASCADE CONSTRAINTS;

-- 3.5 Géographie (LOGEMENT dépend de FOKONTANY, FOKONTANY de COMMUNE)
DROP TABLE LOGEMENT        CASCADE CONSTRAINTS;
DROP TABLE FOKONTANY       CASCADE CONSTRAINTS;
DROP TABLE COMMUNE         CASCADE CONSTRAINTS;

-- ============================================================================
-- 4. SÉQUENCES (uniquement celles du projet CommunE)
-- ============================================================================
DROP SEQUENCE SEQ_COMMUNE;
DROP SEQUENCE SEQ_FOKONTANY;
DROP SEQUENCE SEQ_LOGEMENT;
DROP SEQUENCE SEQ_SEXE;
DROP SEQUENCE SEQ_TYPE_ACTE;
DROP SEQUENCE SEQ_TYPE_ACTE_CHAMP;
DROP SEQUENCE SEQ_TYPE_ACTE_NECESSAIRE;
DROP SEQUENCE SEQ_ACTE;
DROP SEQUENCE SEQ_ACTE_PERSONNE;
DROP SEQUENCE SEQ_RESIDENCE;
DROP SEQUENCE SEQ_PERSONNE;
DROP SEQUENCE SEQ_MARIAGE;

-- ============================================================================
-- 5. FONCTIONS PL/SQL (uniquement celles du projet CommunE)
-- ============================================================================
DROP FUNCTION getseq_commune;
DROP FUNCTION getseq_fokontany;
DROP FUNCTION getseq_logement;
DROP FUNCTION getseq_sexe;
DROP FUNCTION getseq_type_acte;
DROP FUNCTION getseq_type_acte_champ;
DROP FUNCTION getseq_type_acte_necessaire;
DROP FUNCTION getseq_acte;
DROP FUNCTION getseq_acte_personne;
DROP FUNCTION getseq_residence;
DROP FUNCTION getseq_personne;
DROP FUNCTION getseq_mariage;

COMMIT;