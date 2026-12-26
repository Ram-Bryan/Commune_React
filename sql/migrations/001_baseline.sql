-- Migration de référence (baseline) du schéma APJ Commune.
--
-- Cette migration ne rejoue jamais 2-apj.sql, 4-schema.sql ni 5-seed.sql.
-- Elle vérifie uniquement que le socle déjà initialisé existe (tables, vues,
-- séquences, colonnes d'état/traçabilité et contrainte d'unicité des
-- participants) avant que le journal des migrations n'enregistre la baseline.
-- Elle ne modifie aucune donnée métier.

DECLARE
  v_nombre NUMBER;

  PROCEDURE exiger_objet(p_type VARCHAR2, p_nom VARCHAR2) IS
  BEGIN
    SELECT COUNT(*) INTO v_nombre
      FROM user_objects
     WHERE object_type = p_type
       AND object_name = p_nom;
    IF v_nombre = 0 THEN
      RAISE_APPLICATION_ERROR(-20001,
        'Précondition baseline absente : ' || p_type || ' ' || p_nom);
    END IF;
  END;

  PROCEDURE exiger_colonne(p_table VARCHAR2, p_colonne VARCHAR2) IS
  BEGIN
    SELECT COUNT(*) INTO v_nombre
      FROM user_tab_columns
     WHERE table_name = p_table
       AND column_name = p_colonne;
    IF v_nombre = 0 THEN
      RAISE_APPLICATION_ERROR(-20002,
        'Précondition baseline absente : colonne ' || p_table || '.' || p_colonne);
    END IF;
  END;

  PROCEDURE exiger_contrainte(p_table VARCHAR2, p_contrainte VARCHAR2) IS
  BEGIN
    SELECT COUNT(*) INTO v_nombre
      FROM user_constraints
     WHERE table_name = p_table
       AND constraint_name = p_contrainte;
    IF v_nombre = 0 THEN
      RAISE_APPLICATION_ERROR(-20003,
        'Précondition baseline absente : contrainte ' || p_table || '.' || p_contrainte);
    END IF;
  END;

BEGIN
  exiger_objet('TABLE', 'COMMUNE');
  exiger_objet('TABLE', 'FOKONTANY');
  exiger_objet('TABLE', 'LOGEMENT');
  exiger_objet('TABLE', 'PERSONNE');
  exiger_objet('TABLE', 'ACTE');
  exiger_objet('TABLE', 'ACTE_PERSONNE');
  exiger_objet('TABLE', 'HISTORIQUE');
  exiger_objet('TABLE', 'UTILISATEUR');
  exiger_objet('TABLE', 'ROLES');
  exiger_objet('TABLE', 'PARAMCRYPT');
  exiger_objet('TABLE', 'ACTIONROLE');

  exiger_objet('VIEW', 'UTILISATEURVALIDE');
  exiger_objet('VIEW', 'COMMUNE_LIB');
  exiger_objet('VIEW', 'FOKONTANY_LIB');
  exiger_objet('VIEW', 'LOGEMENT_LIB');
  exiger_objet('VIEW', 'ACTE_LIB');

  exiger_objet('SEQUENCE', 'SEQHISTORIQUE');
  exiger_objet('SEQUENCE', 'SEQ_COMMUNE');
  exiger_objet('SEQUENCE', 'SEQ_FOKONTANY');
  exiger_objet('SEQUENCE', 'SEQ_LOGEMENT');
  exiger_objet('SEQUENCE', 'SEQ_PERSONNE');
  exiger_objet('SEQUENCE', 'SEQ_ACTE');
  exiger_objet('SEQUENCE', 'SEQ_ACTE_PERSONNE');
  exiger_objet('SEQUENCE', 'SEQ_ACTIONROLE');
  exiger_objet('SEQUENCE', 'SEQ_PARAMCRYPT');

  exiger_colonne('ACTE', 'ETAT');
  exiger_colonne('ACTE', 'IDUSER');
  exiger_colonne('ACTE_PERSONNE', 'ETAT');
  exiger_colonne('ACTE_PERSONNE', 'IDUSER');
  exiger_contrainte('ACTE_PERSONNE', 'ACTEPERS_UK');
END;
/
