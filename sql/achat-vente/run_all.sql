-- Relance complète du module achat / vente / stock.
-- Supprime les 37 tables/séquences/fonctions cibles, recrée le schéma,
-- applique les migrations additives (dont MVTSRC sur le détail des livraisons
-- client), importe les données AKOHO, exécute les contrôles, puis crée les vues
-- applicatives (y compris les vues APJ_*), et la vue DASHBOARD_LIB étendue.
--
-- À exécuter dans SQL*Plus : @/tmp/achat-vente/run_all.sql

WHENEVER SQLERROR EXIT SQL.SQLCODE

CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/drop.sql

CONNECT akoho/Akoho123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/006_grants_select_akoho.sql

CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/002_referentiels.sql
@/tmp/achat-vente/003_vente.sql
-- Migration additive : ajoute MVTSRC au détail des livraisons client.
@/tmp/achat-vente/migrations/V001__add_mvtsrc_to_bl_client.sql
@/tmp/achat-vente/004_achat.sql
@/tmp/achat-vente/005_stock.sql
@/tmp/achat-vente/007_import_donnees.sql
@/tmp/achat-vente/008_client_personne.sql
@/tmp/achat-vente/009_sequences.sql
@/tmp/achat-vente/010_verification.sql
@/tmp/achat-vente/vues.sql
@/tmp/achat-vente/dashboardlib.sql
