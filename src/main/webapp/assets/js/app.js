/* Fonctions utilitaires minimales pour les formulaires APJ (sans jQuery). */
(function () {
    window.datepicker = function () { /* saisie manuelle au format jj/mm/aaaa */ };
    window.synchro = window.calculer = window.dependantewithtiret = window.uploadFormWS = function () {};

    window.CocheToutCheckbox = window.CocherToutCheckBox = function (master, name) {
        var form = master.form || document;
        var inputs = form.querySelectorAll('input[type=checkbox][name="' + name + '"]');
        for (var i = 0; i < inputs.length; i++) {
            inputs[i].checked = !!master.checked;
        }
    };

    function updateCounters() {
        var tbody = document.getElementById('ajout_multiple_ligne');
        if (!tbody) return;
        var count = tbody.querySelectorAll('tr').length;
        ['nombreLigne', 'nbrLigne', 'indexMultiple'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.value = count;
        });
    }

    function nextIndex() {
        var tbody = document.getElementById('ajout_multiple_ligne');
        if (!tbody) return 0;
        var rows = tbody.querySelectorAll('tr');
        var max = -1;
        for (var i = 0; i < rows.length; i++) {
            var id = rows[i].id || '';
            var m = id.match(/^ligne-multiple-(\d+)$/);
            if (m) max = Math.max(max, parseInt(m[1], 10));
        }
        return max + 1;
    }

    function remapRow(row, oldIdx, newIdx) {
        row.id = 'ligne-multiple-' + newIdx;
        var elements = row.querySelectorAll('*');
        for (var i = 0; i < elements.length; i++) {
            var el = elements[i];
            ['name', 'id'].forEach(function (attr) {
                var val = el.getAttribute(attr);
                if (!val) return;
                if (val.indexOf('_' + oldIdx) !== -1) {
                    val = val.replace(new RegExp('_' + oldIdx + '(?![0-9])', 'g'), '_' + newIdx);
                }
                if (attr === 'id' && val === 'checkbox' + oldIdx) {
                    val = 'checkbox' + newIdx;
                }
                el.setAttribute(attr, val);
            });
            var onclick = el.getAttribute('onclick');
            if (onclick) {
                onclick = onclick.replace(new RegExp('delete_line\\(\\s*' + oldIdx + '\\s*\\)', 'g'), 'delete_line(' + newIdx + ')')
                                 .replace(new RegExp('duplicateSingleRow\\(\\s*' + oldIdx + '\\s*\\)', 'g'), 'duplicateSingleRow(' + newIdx + ')');
                el.setAttribute('onclick', onclick);
            }
            if (el.tagName === 'INPUT') {
                if (el.type === 'checkbox') {
                    el.value = String(newIdx);
                    el.checked = false;
                    if (el.id && el.id.indexOf('checkbox') === 0) el.id = 'checkbox' + newIdx;
                } else if (el.type !== 'hidden' && el.type !== 'button' && el.type !== 'submit' && el.type !== 'reset') {
                    el.value = '';
                } else if (el.type === 'hidden' && (el.name || '').indexOf('id') === 0) {
                    el.value = '';
                }
            } else if (el.tagName === 'SELECT') {
                el.selectedIndex = 0;
            } else if (el.tagName === 'TEXTAREA') {
                el.value = '';
            }
        }
    }

    window.add_line_tab = function () {
        var tbody = document.getElementById('ajout_multiple_ligne');
        if (!tbody) return;
        var lastRow = tbody.querySelector('tr:last-child');
        if (!lastRow) return;
        var oldMatch = (lastRow.id || '').match(/^ligne-multiple-(\d+)$/);
        var oldIdx = oldMatch ? parseInt(oldMatch[1], 10) : tbody.querySelectorAll('tr').length - 1;
        var newIdx = nextIndex();
        var clone = lastRow.cloneNode(true);
        remapRow(clone, oldIdx, newIdx);
        tbody.appendChild(clone);
        updateCounters();
    };

    window.add_line_tabs = function () {
        for (var i = 0; i < 10; i++) window.add_line_tab();
    };

    window.delete_line = function (lineId) {
        var tbody = document.getElementById('ajout_multiple_ligne');
        if (!tbody) return;
        if (tbody.querySelectorAll('tr').length <= 1) return;
        var row = document.getElementById('ligne-multiple-' + lineId);
        if (row) row.parentNode.removeChild(row);
        updateCounters();
    };

    window.duplicateSingleRow = function (lineId) {
        var tbody = document.getElementById('ajout_multiple_ligne');
        if (!tbody) return;
        var row = document.getElementById('ligne-multiple-' + lineId);
        if (!row) return;
        var newIdx = nextIndex();
        var clone = row.cloneNode(true);
        remapRow(clone, lineId, newIdx);
        row.parentNode.insertBefore(clone, row.nextSibling);
        updateCounters();
    };

    window.pagePopUp = function (url) {
        window.open(url, '_blank', 'width=900,height=650,scrollbars=yes');
    };

    document.addEventListener('DOMContentLoaded', function () {
        updateCounters();
        document.addEventListener('input', function(e) { var row=e.target.closest && e.target.closest('tr[id^=ligne-multiple-]'); if(row){ var cb=row.querySelector('input[type=checkbox][name=ids]'); if(cb) cb.checked=true; } });
        document.addEventListener('change', function(e) { var row=e.target.closest && e.target.closest('tr[id^=ligne-multiple-]'); if(row){ var cb=row.querySelector('input[type=checkbox][name=ids]'); if(cb) cb.checked=true; } });
        // Les boutons de ligne "Supprimer" du framework portent name="acte" value="deleteFille".
        var forms = document.querySelectorAll('form');
        for (var i = 0; i < forms.length; i++) {
            (function (form) {
                form.addEventListener('submit', function (event) {
                    var submitter = document.activeElement;
                    if (submitter && submitter.name === 'acte' && submitter.value === 'deleteFille' &&
                        !form.querySelector('input[type=checkbox][name=ids]:checked')) {
                        alert('Veuillez cocher au moins une ligne.');
                        event.preventDefault();
                    }
                });
            })(forms[i]);
        }
    });
})();
