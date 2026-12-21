-- Metadonnees attendues par le framework APJ (ListeColonneTable).
-- Le framework lit COLUMN_NAME (3), DATA_TYPE (4), DATA_PRECISION (8) et DATA_SCALE (9)
-- dans l'ordre COLUMN_ID croissant.
CREATE OR REPLACE VIEW LISTECOLONNETABLE AS
SELECT OWNER,
       TABLE_NAME,
       COLUMN_NAME,
       DATA_TYPE,
       DATA_TYPE_MOD,
       DATA_TYPE_OWNER,
       DATA_LENGTH,
       DATA_PRECISION,
       DATA_SCALE,
       NULLABLE,
       DATA_DEFAULT,
       COLUMN_ID,
       CHAR_LENGTH,
       CHAR_USED
FROM ALL_TAB_COLUMNS;
