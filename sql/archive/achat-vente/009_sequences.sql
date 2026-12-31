-- Migration des données achat / vente / stock : recalage des séquences.
--
-- À exécuter connecté en COMMUNE, après 007_import_donnees.sql et 008_client_personne.sql :
--   sqlplus commune/Commune123@//127.0.0.1:1521/EE.oracle.docker @sql/archive/achat-vente/009_sequences.sql
--
-- Pour chaque table, la séquence SEQ_* est positionnée au-dessus du plus grand
-- numéro de séquence présent dans les ID importés, afin que GETSEQ_* ne produise
-- jamais de doublon. Les ID legacy de forme PREFIX + 6 chiffres + date/heure
-- (12 chiffres) sont lus sur leurs 6 premiers chiffres uniquement.
-- Script réexécutable sans risque (Oracle 11g, sans RESTART).

SET DEFINE OFF
SET SERVEROUTPUT ON SIZE UNLIMITED
SET FEEDBACK OFF
SET VERIFY OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE

DECLARE
  v_max NUMBER;
  PROCEDURE ajuster(p_seq VARCHAR2, p_max NUMBER) IS
    v_courant NUMBER;
    v_delta   NUMBER;
  BEGIN
    -- Consomme une valeur pour connaître le dernier numéro réellement utilisé.
    EXECUTE IMMEDIATE 'SELECT ' || p_seq || '.NEXTVAL FROM DUAL' INTO v_courant;
    IF p_max > v_courant THEN
      v_delta := p_max - v_courant;
      EXECUTE IMMEDIATE 'ALTER SEQUENCE ' || p_seq || ' INCREMENT BY ' || TO_CHAR(v_delta);
      EXECUTE IMMEDIATE 'SELECT ' || p_seq || '.NEXTVAL FROM DUAL' INTO v_courant;
    END IF;
    EXECUTE IMMEDIATE 'ALTER SEQUENCE ' || p_seq || ' INCREMENT BY 1';
    DBMS_OUTPUT.PUT_LINE(RPAD(p_seq, 38) || ' max_id=' || TO_CHAR(p_max) ||
                         ' -> prochaine valeur=' || TO_CHAR(GREATEST(v_courant, p_max) + 1));
  END;
BEGIN
  -- TYPESTOCK
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TYPESTOCK;
  ajuster('SEQ_TYPESTOCK', v_max);

  -- AS_UNITE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_UNITE;
  ajuster('SEQ_UNITE', v_max);

  -- CATEGORIEINGREDIENT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM CATEGORIEINGREDIENT;
  ajuster('SEQ_CATEGING', v_max);

  -- TYPEMAGASIN
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TYPEMAGASIN;
  ajuster('SEQ_TYPEMAGASIN', v_max);

  -- TYPEFOURNISSEUR
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TYPEFOURNISSEUR;
  ajuster('SEQ_TYPEFOURNISSEUR', v_max);

  -- TYPEACHAT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TYPEACHAT;
  ajuster('SEQ_TYPEACHAT', v_max);

  -- MODEPAIEMENT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM MODEPAIEMENT;
  ajuster('SEQ_MODEPAIEMENT', v_max);

  -- TYPEMVTSTOCK
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TYPEMVTSTOCK;
  ajuster('SEQ_TYPEMVTSTOCK', v_max);

  -- MAGASIN2
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM MAGASIN2;
  ajuster('SEQ_MAGASIN2', v_max);

  -- FOURNISSEUR
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM FOURNISSEUR;
  ajuster('SEQ_FOURNISSEUR', v_max);

  -- AS_INGREDIENTS
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_INGREDIENTS;
  ajuster('SEQ_INGREDIENTS', v_max);

  -- TARIF_INGREDIENTS
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TARIF_INGREDIENTS;
  ajuster('SEQ_TARIF_INGREDIENTS', v_max);

  -- EQUIVALENCEVENTE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM EQUIVALENCEVENTE;
  ajuster('SEQ_EQUIVALENCEVENTE', v_max);

  -- HISTORIQUEPRIX
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM HISTORIQUEPRIX;
  ajuster('SEQ_HISTORIQUEPRIX', v_max);

  -- HISTORIQUEPUING
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM HISTORIQUEPUING;
  ajuster('SEQ_HISTORIQUEPUING', v_max);

  -- CLIENT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM CLIENT;
  ajuster('SEQ_CLIENT', v_max);

  -- BONDECOMMANDE_CLIENT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM BONDECOMMANDE_CLIENT;
  ajuster('SEQ_BC_CLIENT', v_max);

  -- BONDECOMMANDE_CLIENT_FILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM BONDECOMMANDE_CLIENT_FILLE;
  ajuster('SEQ_BC_CLIENT_FILLE', v_max);

  -- VENTE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM VENTE;
  ajuster('SEQ_VENTE', v_max);

  -- VENTE_DETAILS
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM VENTE_DETAILS;
  ajuster('SEQ_VENTE_DETAILS', v_max);

  -- AS_BONDELIVRAISON_CLIENT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_BONDELIVRAISON_CLIENT;
  ajuster('SEQ_BL_CLIENT', v_max);

  -- AS_BONDELIVRAISON_CLIENT_FILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_BONDELIVRAISON_CLIENT_FILLE;
  ajuster('SEQ_BL_CLIENT_FILLE', v_max);

  -- DMDACHAT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM DMDACHAT;
  ajuster('SEQ_DMDACHAT', v_max);

  -- DMDACHATFILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM DMDACHATFILLE;
  ajuster('SEQ_DMDACHATFILLE', v_max);

  -- HISTORIQUEVALIDATIONDMDACHAT
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM HISTORIQUEVALIDATIONDMDACHAT;
  ajuster('SEQ_HISTOVALIDATIONDMD', v_max);

  -- FACTUREFOURNISSEUR
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM FACTUREFOURNISSEUR;
  ajuster('SEQ_FACTUREFOURNISSEUR', v_max);

  -- FACTUREFOURNISSEURFILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM FACTUREFOURNISSEURFILLE;
  ajuster('SEQ_FACTUREFOURNISSEURFILLE', v_max);

  -- AS_BONDECOMMANDE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_BONDECOMMANDE;
  ajuster('SEQ_AS_BONDECOMMANDE', v_max);

  -- AS_BONDECOMMANDE_FILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_BONDECOMMANDE_FILLE;
  ajuster('SEQ_AS_BONDECOMMANDE_FILLE', v_max);

  -- AS_BONDELIVRAISON
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_BONDELIVRAISON;
  ajuster('SEQ_AS_BONDELIVRAISON', v_max);

  -- AS_BONDELIVRAISON_FILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM AS_BONDELIVRAISON_FILLE;
  ajuster('SEQ_AS_BONDELIVRAISON_FILLE', v_max);

  -- MVTSTOCK
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM MVTSTOCK;
  ajuster('SEQ_MVTSTOCK', v_max);

  -- MVTSTOCKFILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM MVTSTOCKFILLE;
  ajuster('SEQ_MVTSTOCKFILLE', v_max);

  -- STOCK_ENGAGE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM STOCK_ENGAGE;
  ajuster('SEQ_STOCK_ENGAGE', v_max);

  -- STOCK_ENGAGE_FILLE
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM STOCK_ENGAGE_FILLE;
  ajuster('SEQ_STOCK_ENGAGE_FILLE', v_max);

  -- TRANSFERTSTOCK
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TRANSFERTSTOCK;
  ajuster('SEQ_TRANSFERTSTOCK', v_max);

  -- TRANSFERTSTOCKDETAILS
  SELECT NVL(MAX(CASE
             WHEN REGEXP_LIKE(ID, '^[A-Z]*[0-9]{1,6}$')
               THEN TO_NUMBER(REGEXP_REPLACE(ID, '[^0-9]', ''))
             WHEN REGEXP_LIKE(ID, '^[A-Z]+[0-9]{12}$')
               THEN TO_NUMBER(SUBSTR(REGEXP_SUBSTR(ID, '[0-9]{6}'), 1, 6))
           END), 0)
  INTO v_max FROM TRANSFERTSTOCKDETAILS;
  ajuster('SEQ_TRANSFERTSTOCKDETAILS', v_max);

END;
/

PROMPT Sequences achat / vente / stock recalees.
