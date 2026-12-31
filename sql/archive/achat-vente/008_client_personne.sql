-- Migration des données achat / vente / stock : rapprochement PERSONNE / CLIENT.
--
-- À exécuter connecté en COMMUNE, après 007_import_donnees.sql :
--   sqlplus commune/Commune123@//127.0.0.1:1521/EE.oracle.docker @sql/archive/achat-vente/008_client_personne.sql
--
-- 1. Les CLIENT legacy importés (IDPERSONNE NULL) sont rattachés à une PERSONNE
--    uniquement si le nom complet normalisé (NOM + PRENOM, majuscules, espaces
--    réduits) correspond de façon unique des deux côtés. Sinon IDPERSONNE reste NULL.
-- 2. Un CLIENT est créé pour chaque PERSONNE encore sans CLIENT :
--    ID = CLI + numéro à 6 chiffres au-dessus des CLI existants, NOM = nom complet
--    en majuscules, IDPERSONNE renseigné, ESTACTIF = 1, ACTIF = 1.
--    COMPTEAUXILIAIRE et CODECLIENT restent NULL (pas de compta dans ce module).
--
-- Script réexécutable : les clients déjà liés et les personnes déjà couvertes
-- ne sont pas traités à nouveau.

SET DEFINE OFF
SET SERVEROUTPUT ON SIZE UNLIMITED
SET FEEDBACK OFF
SET VERIFY OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE

DECLARE
  v_lies  NUMBER := 0;
  v_crees NUMBER := 0;
  v_next  NUMBER;
BEGIN
  -- 1. Rapprochement sur nom complet normalisé, uniquement en cas de correspondance
  --    unique côté CLIENT et côté PERSONNE.
  FOR r IN (
    WITH c_norm AS (
      SELECT ID AS id_client,
             UPPER(TRIM(REGEXP_REPLACE(NOM, '[[:space:]]+', ' '))) AS nom_norm
      FROM CLIENT
      WHERE IDPERSONNE IS NULL
        AND NOM IS NOT NULL
    ),
    c_uniq AS (
      SELECT nom_norm, MIN(id_client) AS id_client
      FROM c_norm
      WHERE nom_norm IS NOT NULL
      GROUP BY nom_norm
      HAVING COUNT(*) = 1
    ),
    p_norm AS (
      SELECT p.ID AS id_personne,
             UPPER(TRIM(REGEXP_REPLACE(
               TRIM(p.NOM) || ' ' || NVL(TRIM(p.PRENOM), ''),
               '[[:space:]]+', ' '
             ))) AS nom_norm
      FROM PERSONNE p
      WHERE NOT EXISTS (
        SELECT 1 FROM CLIENT c WHERE c.IDPERSONNE = p.ID
      )
    ),
    p_uniq AS (
      SELECT nom_norm, MIN(id_personne) AS id_personne
      FROM p_norm
      WHERE nom_norm IS NOT NULL
      GROUP BY nom_norm
      HAVING COUNT(*) = 1
    )
    SELECT c_uniq.id_client, p_uniq.id_personne
    FROM c_uniq
    JOIN p_uniq ON p_uniq.nom_norm = c_uniq.nom_norm
    ORDER BY c_uniq.id_client
  ) LOOP
    UPDATE CLIENT SET IDPERSONNE = r.id_personne WHERE ID = r.id_client;
    v_lies := v_lies + 1;
  END LOOP;

  -- 2. Création d'un CLIENT par PERSONNE sans CLIENT lié.
  SELECT NVL(MAX(CASE
                   WHEN REGEXP_LIKE(ID, '^CLI[0-9]+$')
                     THEN TO_NUMBER(SUBSTR(ID, 4))
                 END), 0) + 1
  INTO v_next
  FROM CLIENT;

  FOR r IN (
    SELECT p.ID AS id_personne,
           SUBSTR(
             UPPER(TRIM(TRIM(p.NOM) || ' ' || NVL(TRIM(p.PRENOM), ''))),
             1, 255
           ) AS nom_client
    FROM PERSONNE p
    WHERE NOT EXISTS (
      SELECT 1 FROM CLIENT c WHERE c.IDPERSONNE = p.ID
    )
    ORDER BY p.ID
  ) LOOP
    INSERT INTO CLIENT (
      ID, NOM, IDPERSONNE, ESTACTIF, ACTIF
    ) VALUES (
      'CLI' || LPAD(v_next, 6, '0'), r.nom_client, r.id_personne, 1, 1
    );
    v_next := v_next + 1;
    v_crees := v_crees + 1;
  END LOOP;

  COMMIT;
  DBMS_OUTPUT.PUT_LINE('Clients legacy rattaches a une PERSONNE : ' || v_lies);
  DBMS_OUTPUT.PUT_LINE('Clients crees pour des PERSONNE          : ' || v_crees);
END;
/

PROMPT Rapprochement PERSONNE / CLIENT termine.
