SET SERVEROUTPUT ON SIZE UNLIMITED;
SET FEEDBACK ON;

-- ============================================================
-- 1. SUPPRESSION DES 37 FONCTIONS
-- ============================================================

BEGIN
    FOR r IN (
        SELECT object_name
        FROM user_objects
        WHERE object_type = 'FUNCTION'
          AND object_name LIKE 'GETSEQ_%'
    ) LOOP
        EXECUTE IMMEDIATE
            'DROP FUNCTION "' || r.object_name || '"';

        DBMS_OUTPUT.PUT_LINE('FUNCTION supprimee : ' || r.object_name);
    END LOOP;
END;
/

-- ============================================================
-- 2. SUPPRESSION DES 37 TABLES
-- CASCADE CONSTRAINTS : supprime egalement les contraintes FK
-- PURGE : suppression definitive sans passer par la recycle bin
-- ============================================================

BEGIN
    FOR r IN (
        SELECT table_name
        FROM user_tables
        WHERE table_name IN (
            'TYPESTOCK',
            'AS_UNITE',
            'CATEGORIEINGREDIENT',
            'TYPEMAGASIN',
            'MAGASIN2',
            'TYPEFOURNISSEUR',
            'FOURNISSEUR',
            'TYPEACHAT',
            'MODEPAIEMENT',
            'TYPEMVTSTOCK',
            'AS_INGREDIENTS',
            'TARIF_INGREDIENTS',
            'EQUIVALENCEVENTE',
            'HISTORIQUEPRIX',
            'HISTORIQUEPUING',
            'CLIENT',
            'BONDECOMMANDE_CLIENT',
            'BONDECOMMANDE_CLIENT_FILLE',
            'VENTE',
            'VENTE_DETAILS',
            'AS_BONDELIVRAISON_CLIENT',
            'AS_BONDELIVRAISON_CLIENT_FILLE',
            'DMDACHAT',
            'DMDACHATFILLE',
            'HISTORIQUEVALIDATIONDMDACHAT',
            'FACTUREFOURNISSEUR',
            'FACTUREFOURNISSEURFILLE',
            'AS_BONDECOMMANDE',
            'AS_BONDECOMMANDE_FILLE',
            'AS_BONDELIVRAISON',
            'AS_BONDELIVRAISON_FILLE',
            'MVTSTOCK',
            'MVTSTOCKFILLE',
            'STOCK_ENGAGE',
            'STOCK_ENGAGE_FILLE',
            'TRANSFERTSTOCK',
            'TRANSFERTSTOCKDETAILS'
        )
    ) LOOP
        EXECUTE IMMEDIATE
            'DROP TABLE "' || r.table_name ||
            '" CASCADE CONSTRAINTS PURGE';

        DBMS_OUTPUT.PUT_LINE('TABLE supprimee : ' || r.table_name);
    END LOOP;
END;
/

-- ============================================================
-- 3. SUPPRESSION DES 37 SEQUENCES
-- ============================================================

BEGIN
    FOR r IN (
        SELECT sequence_name
        FROM user_sequences
        WHERE sequence_name IN (
            'SEQ_INGREDIENTS',
            'SEQ_UNITE',
            'SEQ_CATEGING',
            'SEQ_TYPESTOCK',
            'SEQ_TARIF_INGREDIENTS',
            'SEQ_EQUIVALENCEVENTE',
            'SEQ_HISTORIQUEPRIX',
            'SEQ_HISTORIQUEPUING',
            'SEQ_FOURNISSEUR',
            'SEQ_TYPEFOURNISSEUR',
            'SEQ_TYPEACHAT',
            'SEQ_MODEPAIEMENT',
            'SEQ_MAGASIN2',
            'SEQ_TYPEMAGASIN',
            'SEQ_TYPEMVTSTOCK',
            'SEQ_CLIENT',
            'SEQ_BC_CLIENT',
            'SEQ_BC_CLIENT_FILLE',
            'SEQ_VENTE',
            'SEQ_VENTE_DETAILS',
            'SEQ_BL_CLIENT',
            'SEQ_BL_CLIENT_FILLE',
            'SEQ_DMDACHAT',
            'SEQ_DMDACHATFILLE',
            'SEQ_HISTOVALIDATIONDMD',
            'SEQ_FACTUREFOURNISSEUR',
            'SEQ_FACTUREFOURNISSEURFILLE',
            'SEQ_AS_BONDECOMMANDE',
            'SEQ_AS_BONDECOMMANDE_FILLE',
            'SEQ_AS_BONDELIVRAISON',
            'SEQ_AS_BONDELIVRAISON_FILLE',
            'SEQ_MVTSTOCK',
            'SEQ_MVTSTOCKFILLE',
            'SEQ_STOCK_ENGAGE',
            'SEQ_STOCK_ENGAGE_FILLE',
            'SEQ_TRANSFERTSTOCK',
            'SEQ_TRANSFERTSTOCKDETAILS'
        )
    ) LOOP
        EXECUTE IMMEDIATE
            'DROP SEQUENCE "' || r.sequence_name || '"';

        DBMS_OUTPUT.PUT_LINE('SEQUENCE supprimee : ' || r.sequence_name);
    END LOOP;
END;
/

-- ============================================================
-- 4. ANNULATION DES PRIVILEGES SELECT SUR AKOHO
-- ============================================================

BEGIN
    -- Les GRANT sont accordés par AKOHO : COMMUNE ne peut pas les révoquer.
    IF USER = 'AKOHO' THEN
    FOR r IN (
        SELECT table_name
        FROM (
            SELECT 'TYPESTOCK' table_name FROM DUAL UNION ALL
            SELECT 'AS_UNITE' FROM DUAL UNION ALL
            SELECT 'CATEGORIEINGREDIENT' FROM DUAL UNION ALL
            SELECT 'TYPEMAGASIN' FROM DUAL UNION ALL
            SELECT 'TYPEFOURNISSEUR' FROM DUAL UNION ALL
            SELECT 'TYPEACHAT' FROM DUAL UNION ALL
            SELECT 'MODEPAIEMENT' FROM DUAL UNION ALL
            SELECT 'TYPEMVTSTOCK' FROM DUAL UNION ALL
            SELECT 'MAGASIN2' FROM DUAL UNION ALL
            SELECT 'FOURNISSEUR' FROM DUAL UNION ALL
            SELECT 'AS_INGREDIENTS' FROM DUAL UNION ALL
            SELECT 'TARIF_INGREDIENTS' FROM DUAL UNION ALL
            SELECT 'EQUIVALENCEVENTE' FROM DUAL UNION ALL
            SELECT 'HISTORIQUEPRIX' FROM DUAL UNION ALL
            SELECT 'HISTORIQUEPUING' FROM DUAL UNION ALL
            SELECT 'CLIENT' FROM DUAL UNION ALL
            SELECT 'BONDECOMMANDE_CLIENT' FROM DUAL UNION ALL
            SELECT 'BONDECOMMANDE_CLIENT_FILLE' FROM DUAL UNION ALL
            SELECT 'VENTE' FROM DUAL UNION ALL
            SELECT 'VENTE_DETAILS' FROM DUAL UNION ALL
            SELECT 'AS_BONDELIVRAISON_CLIENT' FROM DUAL UNION ALL
            SELECT 'AS_BONDELIVRAISON_CLIENT_FILLE' FROM DUAL UNION ALL
            SELECT 'DMDACHAT' FROM DUAL UNION ALL
            SELECT 'DMDACHATFILLE' FROM DUAL UNION ALL
            SELECT 'HISTORIQUEVALIDATIONDMDACHAT' FROM DUAL UNION ALL
            SELECT 'AS_BONDECOMMANDE' FROM DUAL UNION ALL
            SELECT 'AS_BONDECOMMANDE_FILLE' FROM DUAL UNION ALL
            SELECT 'FACTUREFOURNISSEUR' FROM DUAL UNION ALL
            SELECT 'FACTUREFOURNISSEURFILLE' FROM DUAL UNION ALL
            SELECT 'AS_BONDELIVRAISON' FROM DUAL UNION ALL
            SELECT 'AS_BONDELIVRAISON_FILLE' FROM DUAL UNION ALL
            SELECT 'MVTSTOCK' FROM DUAL UNION ALL
            SELECT 'MVTSTOCKFILLE' FROM DUAL UNION ALL
            SELECT 'STOCK_ENGAGE' FROM DUAL UNION ALL
            SELECT 'STOCK_ENGAGE_FILLE' FROM DUAL UNION ALL
            SELECT 'TRANSFERTSTOCK' FROM DUAL UNION ALL
            SELECT 'TRANSFERTSTOCKDETAILS' FROM DUAL
        )
    ) LOOP
        BEGIN
            EXECUTE IMMEDIATE
                'REVOKE SELECT ON AKOHO.' ||
                r.table_name || ' FROM COMMUNE';

            DBMS_OUTPUT.PUT_LINE(
                'GRANT SELECT revoque : AKOHO.' || r.table_name
            );
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLCODE != -1927 THEN
                    DBMS_OUTPUT.PUT_LINE(
                        'REVOKE ignore : AKOHO.' ||
                        r.table_name || ' (' || SQLERRM || ')'
                    );
                END IF;
        END;
    END LOOP;
    END IF;
END;
/

-- ============================================================
-- 5. VERIFICATION FINALE
-- ============================================================

PROMPT ==========================================
PROMPT VERIFICATION APRES SUPPRESSION
PROMPT ==========================================

SELECT 'TABLES RESTANTES' AS TYPE, COUNT(*) AS NOMBRE
FROM USER_TABLES
WHERE TABLE_NAME IN (
    'TYPESTOCK', 'AS_UNITE', 'CATEGORIEINGREDIENT',
    'TYPEMAGASIN', 'MAGASIN2', 'TYPEFOURNISSEUR',
    'FOURNISSEUR', 'TYPEACHAT', 'MODEPAIEMENT',
    'TYPEMVTSTOCK', 'AS_INGREDIENTS', 'TARIF_INGREDIENTS',
    'EQUIVALENCEVENTE', 'HISTORIQUEPRIX', 'HISTORIQUEPUING',
    'CLIENT', 'BONDECOMMANDE_CLIENT', 'BONDECOMMANDE_CLIENT_FILLE',
    'VENTE', 'VENTE_DETAILS', 'AS_BONDELIVRAISON_CLIENT',
    'AS_BONDELIVRAISON_CLIENT_FILLE', 'DMDACHAT',
    'DMDACHATFILLE', 'HISTORIQUEVALIDATIONDMDACHAT',
    'FACTUREFOURNISSEUR', 'FACTUREFOURNISSEURFILLE',
    'AS_BONDECOMMANDE', 'AS_BONDECOMMANDE_FILLE',
    'AS_BONDELIVRAISON', 'AS_BONDELIVRAISON_FILLE',
    'MVTSTOCK', 'MVTSTOCKFILLE', 'STOCK_ENGAGE',
    'STOCK_ENGAGE_FILLE', 'TRANSFERTSTOCK',
    'TRANSFERTSTOCKDETAILS'
)
UNION ALL
SELECT 'SEQUENCES RESTANTES', COUNT(*)
FROM USER_SEQUENCES
WHERE SEQUENCE_NAME LIKE 'SEQ_%'
  AND SEQUENCE_NAME IN (
    'SEQ_INGREDIENTS', 'SEQ_UNITE', 'SEQ_CATEGING',
    'SEQ_TYPESTOCK', 'SEQ_TARIF_INGREDIENTS',
    'SEQ_EQUIVALENCEVENTE', 'SEQ_HISTORIQUEPRIX',
    'SEQ_HISTORIQUEPUING', 'SEQ_FOURNISSEUR',
    'SEQ_TYPEFOURNISSEUR', 'SEQ_TYPEACHAT',
    'SEQ_MODEPAIEMENT', 'SEQ_MAGASIN2',
    'SEQ_TYPEMAGASIN', 'SEQ_TYPEMVTSTOCK', 'SEQ_CLIENT',
    'SEQ_BC_CLIENT', 'SEQ_BC_CLIENT_FILLE', 'SEQ_VENTE',
    'SEQ_VENTE_DETAILS', 'SEQ_BL_CLIENT',
    'SEQ_BL_CLIENT_FILLE', 'SEQ_DMDACHAT',
    'SEQ_DMDACHATFILLE', 'SEQ_HISTOVALIDATIONDMD',
    'SEQ_FACTUREFOURNISSEUR',
    'SEQ_FACTUREFOURNISSEURFILLE',
    'SEQ_AS_BONDECOMMANDE',
    'SEQ_AS_BONDECOMMANDE_FILLE',
    'SEQ_AS_BONDELIVRAISON',
    'SEQ_AS_BONDELIVRAISON_FILLE', 'SEQ_MVTSTOCK',
    'SEQ_MVTSTOCKFILLE', 'SEQ_STOCK_ENGAGE',
    'SEQ_STOCK_ENGAGE_FILLE', 'SEQ_TRANSFERTSTOCK',
    'SEQ_TRANSFERTSTOCKDETAILS'
)
UNION ALL
SELECT 'FONCTIONS GETSEQ RESTANTES', COUNT(*)
FROM USER_OBJECTS
WHERE OBJECT_TYPE = 'FUNCTION'
  AND OBJECT_NAME LIKE 'GETSEQ_%';

PROMPT ==========================================
PROMPT DROP TERMINE
PROMPT ==========================================