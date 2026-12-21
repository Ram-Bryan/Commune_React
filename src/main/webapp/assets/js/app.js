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

        // APJ emits Material Symbols ligature names. Render the icons locally so
        // the UI does not depend on the external Material Symbols font.
        var iconPaths = {
            expand_all: '<path d="M8 3H3v5M3 3l6 6M16 3h5v5m0-5-6 6M8 21H3v-5m0 5 6-6m7 6h5v-5m0 5-6-6"/>',
            search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4.5 4.5"/>',
            filter_alt: '<path d="M3 5h18l-7 8v5l-4 2v-7z"/>',
            file_export: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M13 3v5h5M12 15h9m-4-4 4 4-4 4"/>',
            view_column: '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/>',
            cancel: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
            close: '<path d="m6 6 12 12M18 6 6 18"/>',
            add: '<path d="M12 5v14M5 12h14"/>',
            expand_more: '<path d="m6 9 6 6 6-6"/>',
            check: '<path d="m5 12 4 4L19 6"/>',
            check_circle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
            chevron_left: '<path d="m15 18-6-6 6-6"/>',
            chevron_right: '<path d="m9 18 6-6-6-6"/>'
        };
        document.querySelectorAll('.material-symbols-rounded').forEach(function (icon) {
            var name = icon.textContent.trim();
            if (!iconPaths[name]) return;
            icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + iconPaths[name] + '</svg>';
            icon.setAttribute('aria-hidden', 'true');
        });

        // APJ emits Bootstrap data-toggle/data-target attributes. Provide the small
        // modal behavior needed here without importing Bootstrap or editing APJ.
        function closeModal(modal) {
            if (!modal) return;
            modal.classList.remove('show');
            modal.setAttribute('aria-hidden', 'true');
            if (!document.querySelector('.modal.show')) document.body.classList.remove('modal-open');
        }
        document.addEventListener('click', function (event) {
            var trigger = event.target.closest && event.target.closest('[data-toggle="modal"][data-target]');
            if (trigger) {
                var modal = document.querySelector(trigger.getAttribute('data-target'));
                if (modal) {
                    event.preventDefault();
                    modal.classList.add('show');
                    modal.setAttribute('aria-hidden', 'false');
                    document.body.classList.add('modal-open');
                }
                return;
            }
            var dismiss = event.target.closest && event.target.closest('[data-dismiss="modal"]');
            if (dismiss) {
                event.preventDefault();
                closeModal(dismiss.closest('.modal'));
                return;
            }
            if (event.target.classList && event.target.classList.contains('modal')) closeModal(event.target);
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                var openedModal = document.querySelector('.modal.show');
                if (openedModal) closeModal(openedModal);
            }
        });

        var sidebarToggle = document.querySelector('[data-sidebar-toggle]');
        var sidebarBackdrop = document.getElementById('sidebarBackdrop');
        function closeSidebar() {
            document.body.classList.remove('nav-open');
            if (sidebarToggle) sidebarToggle.setAttribute('aria-expanded', 'false');
        }
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', function () {
                var open = document.body.classList.toggle('nav-open');
                sidebarToggle.setAttribute('aria-expanded', String(open));
            });
        }
        if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebar);
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') closeSidebar();
        });

        // Highlight the current JSP route in the sidebar.
        var params = new URLSearchParams(window.location.search);
        var currentPage = params.get('but');
        if (currentPage) {
            document.querySelectorAll('.sidebar a[href]').forEach(function (link) {
                var target = new URL(link.href, window.location.href).searchParams.get('but');
                if (target === currentPage) {
                    link.setAttribute('aria-current', 'page');
                    link.scrollIntoView({ block: 'nearest' });
                }
            });
        }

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
