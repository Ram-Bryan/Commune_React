-- Fixture de test des refus de rôle APJ.
-- À exécuter uniquement sur une base de test.
--
-- Crée (ou met à jour) le rôle « agent » (rang 2, sous le rang DG 9), le
-- compte « testrefus » (mot de passe en clair : testrefus) et deux règles
-- ACTIONROLE limitées à ce compte : insertion et modification sur LOGEMENT,
-- sans règle de suppression. Les règles sont rattachées à UTILISATEUR='2000'
-- afin de ne pas modifier les droits du compte administrateur existant.
--
-- Exemple :
--   docker exec oracle bash -lc 'export ORACLE_HOME=/u01/app/oracle/product/11.2.0/EE; export ORACLE_SID=EE; export PATH=$ORACLE_HOME/bin:$PATH; sqlplus -s commune/Commune123 @...'

MERGE INTO ROLES r
USING (SELECT 'agent' AS idrole FROM dual) s
ON (r.IDROLE = s.idrole)
WHEN MATCHED THEN
  UPDATE SET r.DESCROLE = 'AGENT DE TEST', r.RANG = 2
WHEN NOT MATCHED THEN
  INSERT (IDROLE, DESCROLE, RANG)
  VALUES ('agent', 'AGENT DE TEST', 2);

MERGE INTO UTILISATEUR u
USING (SELECT 2000 AS refuser FROM dual) s
ON (u.REFUSER = s.refuser)
WHEN MATCHED THEN
  UPDATE SET u.LOGINUSER = 'testrefus',
             u.PWDUSER = 'paopnabqo',
             u.NOMUSER = 'Utilisateur test refusal',
             u.ADRUSER = 'DIR99',
             u.TELUSER = NULL,
             u.IDROLE = 'agent'
WHEN NOT MATCHED THEN
  INSERT (REFUSER, LOGINUSER, PWDUSER, NOMUSER, ADRUSER, TELUSER, IDROLE)
  VALUES (2000, 'testrefus', 'paopnabqo', 'Utilisateur test refusal',
          'DIR99', NULL, 'agent');

DELETE FROM PARAMCRYPT WHERE IDUTILISATEUR = '2000';
INSERT INTO PARAMCRYPT (ID, NIVEAU, CROISSANTE, IDUTILISATEUR)
VALUES ('TEST2000', 4, 1, '2000');

DELETE FROM ACTIONROLE
WHERE ID IN ('AR_TEST_INSERT', 'AR_TEST_UPDATE')
   OR UTILISATEUR = '2000';
INSERT INTO ACTIONROLE
  (ID, NOMTABLEOBJET, ACTION, ROLEMINIMUM, DIRECTION, UTILISATEUR, GROUPETABLE)
VALUES
  ('AR_TEST_INSERT', 'logement', 'insert', 2, NULL, '2000', NULL);
INSERT INTO ACTIONROLE
  (ID, NOMTABLEOBJET, ACTION, ROLEMINIMUM, DIRECTION, UTILISATEUR, GROUPETABLE)
VALUES
  ('AR_TEST_UPDATE', 'logement', 'update', 2, NULL, '2000', NULL);

COMMIT;
