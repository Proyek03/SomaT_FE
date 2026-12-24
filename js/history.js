/**
 * SomaT - History Controller (Material Design 3)
 * Handles historical tomato leaf inspection data, filtering, search, pagination, and deletion.
 */

document.addEventListener('DOMContentLoaded', () => {
    Auth.requireAuth();

    const userNameSpan = document.getElementById('userName');
    const user = Auth.getUser();
    if (userNameSpan && user) {
        userNameSpan.textContent = user.name || 'Petani Hebat';
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }

    // DOM Elements
    const totalCheckedCount = document.getElementById('totalCheckedCount');
    const totalCheckedSubtitle = document.getElementById('totalCheckedSubtitle');
    const historySearchInput = document.getElementById('historySearchInput');
    const filterAllBtn = document.getElementById('filter-all');
    const filterSupportedBtn = document.getElementById('filter-supported');
    const filterReviewBtn = document.getElementById('filter-review');
    const refreshBtn = document.getElementById('refreshBtn');

    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const errorState = document.getElementById('errorState');
    const historyTable = document.getElementById('historyTable');
    const historyTableBody = document.getElementById('historyTableBody');

    const paginationFooter = document.getElementById('paginationFooter');
    const pageShowingText = document.getElementById('pageShowingText');
    const pageTotalText = document.getElementById('pageTotalText');
    const prevPageBtn = document.getElementById('prevPageBtn');
    const nextPageBtn = document.getElementById('nextPageBtn');
    const paginationNumbers = document.getElementById('paginationNumbers');

    let allHistoryItems = [];
    let currentFilter = 'all';
    let currentPage = 1;
    const itemsPerPage = 9;

    function showErrorBanner(msg) {
        if (!errorState) return;
        errorState.className = 'm3-banner m3-banner--error';
        errorState.replaceChildren();
        if (window.SomatIcons) errorState.appendChild(window.SomatIcons.create('alert', 'm3-icon--sm'));
        const span = document.createElement('span');
        span.textContent = msg;
        errorState.appendChild(span);
    }

    function hideErrorBanner() {
        if (errorState) errorState.className = 'm3-banner m3-banner--error hidden';
    }

    function friendlyDiseaseInfo(name, item) {
        const s = String(name || '').toLowerCase();
        if (item && item.overall_status === 'REJECTED_NON_PLANT') {
            return { title: 'Tidak Dikenali Model', subtitle: 'Bukan Daun Tanaman Tomat' };
        }
        if (item && item.branch === 'NO_BOX') {
            return { title: 'Healthy', subtitle: 'Diagnosis Awal: Sehat (Bebas Gejala)' };
        }
        if (item && item.branch === 'BOX' && (item.accepted_count || 0) === 0) {
            return { title: 'Perlu Pemeriksaan Lapangan', subtitle: 'Diagnosis Awal: Gejala Belum Terkonfirmasi' };
        }
        if (item && item.overall_status === 'LOW_QUALITY') {
            return { title: 'Tidak Dikenali Model', subtitle: 'Foto buram atau di luar distribusi data' };
        }
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) {
            return { title: 'Early Blight', subtitle: 'Bercak kering (A. solani)' };
        }
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) {
            return { title: 'Late Blight', subtitle: 'Busuk daun (P. infestans)' };
        }
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) {
            return { title: 'Leaf Mold', subtitle: 'Kapang daun (P. fulva)' };
        }
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) {
            return { title: 'Bacterial Spot', subtitle: 'Bercak bakteri (Xanthomonas)' };
        }
        if (s.includes('healthy') || s.includes('sehat')) {
            return { title: 'Healthy', subtitle: 'Sehat (Bebas Gejala)' };
        }
        return { title: name || 'Pemeriksaan Daun', subtitle: 'Diagnosis Awal Tanaman' };
    }

    function isSupported(item) {
        if (item.overall_status === 'REJECTED_NON_PLANT') return false;
        if (item.branch === 'NO_BOX') return true;
        if ((item.accepted_count || 0) > 0) return true;
        return item.overall_status === 'SUPPORTED_AGREEMENT' || item.overall_status === 'KNOWN';
    }

    // =================================================================
    // LOAD HISTORY DATA
    // =================================================================

    loadHistory();

    async function loadHistory() {
        hideErrorBanner();
        if (loadingState) loadingState.classList.remove('hidden');
        if (emptyState) emptyState.classList.add('hidden');
        if (historyTable) historyTable.classList.add('hidden');
        if (paginationFooter) paginationFooter.classList.add('hidden');
        if (historyTableBody) historyTableBody.replaceChildren();

        try {
            const token = Auth.getToken();
            if (!token) throw new Error('Sesi Anda telah berakhir. Silakan masuk kembali.');

            const res = await fetch(`${CONFIG.API_BASE_URL}/history`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const text = await res.text();
            let data = {};
            try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan format JSON valid.'); }

            if (!res.ok) throw new Error(data.message || 'Gagal memuat catatan riwayat.');

            allHistoryItems = data.data || [];
            updateSummaryCounters();
            renderFilteredTable();
        } catch (err) {
            console.error('Error load history:', err);
            showErrorBanner(err.message || 'Tidak dapat terhubung ke server backend.');
        } finally {
            if (loadingState) loadingState.classList.add('hidden');
        }
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            currentPage = 1;
            loadHistory();
        });
    }

    function updateSummaryCounters() {
        const total = allHistoryItems.length;
        if (totalCheckedCount) totalCheckedCount.textContent = `${total}`;
        if (totalCheckedSubtitle) {
            totalCheckedSubtitle.textContent = total > 0
                ? 'Seluruh catatan pemeriksaan kebun tomat tersimpan rapi'
                : 'Belum ada data pemeriksaan tersimpan';
        }

        const supportedCount = allHistoryItems.filter(isSupported).length;
        const reviewCount = allHistoryItems.length - supportedCount;

        if (filterAllBtn) filterAllBtn.textContent = `Semua Catatan (${total})`;
        if (filterSupportedBtn) filterSupportedBtn.textContent = `Meyakinkan (${supportedCount})`;
        if (filterReviewBtn) filterReviewBtn.textContent = `Perlu Dicek (${reviewCount})`;
    }

    // =================================================================
    // FILTER & SEARCH LOGIC
    // =================================================================

    function getFilteredItems() {
        const query = (historySearchInput ? historySearchInput.value : '').toLowerCase().trim();

        return allHistoryItems.filter((item) => {
            if (currentFilter === 'supported' && !isSupported(item)) return false;
            if (currentFilter === 'review' && isSupported(item)) return false;

            if (query) {
                const info = friendlyDiseaseInfo(item.final_diagnosis, item);
                const dateStr = new Date(item.created_at).toLocaleString('id-ID', {
                    dateStyle: 'medium',
                    timeStyle: 'short'
                }).toLowerCase();

                const hay = [
                    `#${item.id}`,
                    info.title,
                    info.subtitle,
                    item.final_diagnosis || '',
                    item.overall_status || '',
                    dateStr
                ].join(' ').toLowerCase();

                if (!hay.includes(query)) return false;
            }
            return true;
        });
    }

    function setFilterActive(activeBtn, type) {
        currentFilter = type;
        currentPage = 1;

        [filterAllBtn, filterSupportedBtn, filterReviewBtn].forEach((b) => {
            if (!b) return;
            const active = b === activeBtn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
        });

        renderFilteredTable();
    }

    if (filterAllBtn) filterAllBtn.addEventListener('click', () => setFilterActive(filterAllBtn, 'all'));
    if (filterSupportedBtn) filterSupportedBtn.addEventListener('click', () => setFilterActive(filterSupportedBtn, 'supported'));
    if (filterReviewBtn) filterReviewBtn.addEventListener('click', () => setFilterActive(filterReviewBtn, 'review'));
    if (historySearchInput) {
        historySearchInput.addEventListener('input', () => {
            currentPage = 1;
            renderFilteredTable();
        });
    }

    // =================================================================
    // TABLE & PAGINATION RENDERING
    // =================================================================

    function renderFilteredTable() {
        const filtered = getFilteredItems();
        const total = filtered.length;

        if (total === 0) {
            if (allHistoryItems.length === 0) {
                if (emptyState) emptyState.classList.remove('hidden');
                if (historyTable) historyTable.classList.add('hidden');
            } else {
                if (emptyState) emptyState.classList.add('hidden');
                if (historyTable) historyTable.classList.remove('hidden');
                historyTableBody.replaceChildren();
                const tr = document.createElement('tr');
                const td = document.createElement('td');
                td.colSpan = 6;
                td.className = 'text-muted';
                td.style.textAlign = 'center';
                td.style.padding = '28px 12px';
                td.textContent = 'Tidak ditemukan catatan yang cocok dengan filter atau kata kunci.';
                tr.appendChild(td);
                historyTableBody.appendChild(tr);
            }
            if (paginationFooter) paginationFooter.classList.add('hidden');
            return;
        }

        if (emptyState) emptyState.classList.add('hidden');
        if (historyTable) historyTable.classList.remove('hidden');

        const totalPages = Math.ceil(total / itemsPerPage);
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIdx = (currentPage - 1) * itemsPerPage;
        const endIdx = Math.min(startIdx + itemsPerPage, total);
        const pageItems = filtered.slice(startIdx, endIdx);

        historyTableBody.replaceChildren();
        pageItems.forEach((item) => {
            historyTableBody.appendChild(createHistoryRow(item));
        });

        if (paginationFooter) {
            paginationFooter.classList.remove('hidden');
            if (pageShowingText) pageShowingText.textContent = `${startIdx + 1} - ${endIdx}`;
            if (pageTotalText) pageTotalText.textContent = `${total}`;

            if (prevPageBtn) {
                prevPageBtn.disabled = currentPage === 1;
                prevPageBtn.onclick = () => {
                    if (currentPage > 1) {
                        currentPage--;
                        renderFilteredTable();
                    }
                };
            }
            if (nextPageBtn) {
                nextPageBtn.disabled = currentPage === totalPages;
                nextPageBtn.onclick = () => {
                    if (currentPage < totalPages) {
                        currentPage++;
                        renderFilteredTable();
                    }
                };
            }

            renderPaginationNumbers(totalPages);
        }
    }

    function createHistoryRow(item) {
        const tr = document.createElement('tr');
        tr.id = `row-history-${item.id}`;

        const info = friendlyDiseaseInfo(item.final_diagnosis, item);
        const supported = isSupported(item);
        const rawPath = item.image_path || '';
        const imageUrl = rawPath.startsWith('http') || rawPath.startsWith('data:')
            ? rawPath
            : (rawPath ? `${CONFIG.BACKEND_URL}${rawPath}` : '');

        const dt = new Date(item.created_at);
        const dateStr = dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        const timeStr = dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });

        // 1. Thumbnail
        const tdThumb = document.createElement('td');
        const img = document.createElement('img');
        img.className = 'history-thumb';
        img.alt = info.title;
        if (imageUrl) img.src = imageUrl;
        tdThumb.appendChild(img);

        // 2. Diagnosis + ID (Repeated identifier between list & detail)
        const tdDiag = document.createElement('td');
        const titleEl = document.createElement('div');
        titleEl.className = 't-title-sm';
        titleEl.textContent = `#${item.id} · ${info.title}`;
        const subEl = document.createElement('div');
        subEl.className = 't-body-sm text-muted';
        subEl.textContent = info.subtitle;
        tdDiag.append(titleEl, subEl);

        // 3. Status Pill
        const tdStatus = document.createElement('td');
        const pill = document.createElement('span');
        const dot = document.createElement('span');
        if (item.overall_status === 'REJECTED_NON_PLANT') {
            pill.className = 'status-pill status-pill--low';
            dot.className = 'status-dot status-dot--low';
            pill.append(dot, document.createTextNode('Tidak Dikenali'));
        } else if (supported) {
            pill.className = 'status-pill status-pill--verified';
            dot.className = 'status-dot status-dot--verified';
            pill.append(dot, document.createTextNode('Meyakinkan'));
        } else {
            pill.className = 'status-pill status-pill--review';
            dot.className = 'status-dot status-dot--review';
            pill.append(dot, document.createTextNode('Perlu Dicek'));
        }
        tdStatus.appendChild(pill);

        // 4. Leaf summary
        const tdLeaf = document.createElement('td');
        const accepted = item.accepted_count || 0;
        const review = item.review_count || 0;
        if (item.overall_status === 'REJECTED_NON_PLANT') {
            tdLeaf.className = 't-body-sm text-muted';
            tdLeaf.textContent = 'Non-Tanaman';
        } else if (item.branch === 'NO_BOX') {
            tdLeaf.className = 't-body-sm text-primary';
            tdLeaf.textContent = 'Kanopi bebas gejala';
        } else if (item.branch === 'BOX') {
            tdLeaf.className = 't-body-sm tabular';
            tdLeaf.textContent = `${accepted} meyakinkan · ${review} dicek`;
        } else {
            tdLeaf.className = 't-body-sm text-muted';
            tdLeaf.textContent = 'Tidak dikenali';
        }

        // 5. Date
        const tdDate = document.createElement('td');
        tdDate.style.whiteSpace = 'nowrap';
        const d1 = document.createElement('div');
        d1.className = 't-label-md tabular';
        d1.textContent = dateStr;
        const d2 = document.createElement('div');
        d2.className = 't-body-sm text-muted tabular';
        d2.textContent = timeStr;
        tdDate.append(d1, d2);

        // 6. Actions
        const tdAct = document.createElement('td');
        tdAct.style.textAlign = 'right';
        tdAct.style.whiteSpace = 'nowrap';
        const actWrap = document.createElement('div');
        actWrap.style.display = 'inline-flex';
        actWrap.style.alignItems = 'center';
        actWrap.style.gap = '6px';

        const viewLink = document.createElement('a');
        viewLink.href = `detail.html?id=${encodeURIComponent(item.id)}`;
        viewLink.className = 'm3-btn m3-btn--tonal m3-btn--sm';
        viewLink.textContent = 'Lihat Hasil';
        if (window.SomatIcons) viewLink.appendChild(window.SomatIcons.create('chevronRight', 'm3-icon--sm'));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'm3-icon-btn m3-icon-btn--danger';
        delBtn.title = `Hapus catatan #${item.id}`;
        delBtn.setAttribute('aria-label', `Hapus catatan #${item.id}`);
        if (window.SomatIcons) delBtn.appendChild(window.SomatIcons.create('trash', 'm3-icon--sm'));
        delBtn.addEventListener('click', () => deleteHistoryRecord(item.id, tr, delBtn));

        actWrap.append(viewLink, delBtn);
        tdAct.appendChild(actWrap);

        tr.append(tdThumb, tdDiag, tdStatus, tdLeaf, tdDate, tdAct);
        return tr;
    }

    function renderPaginationNumbers(totalPages) {
        if (!paginationNumbers) return;
        paginationNumbers.replaceChildren();

        for (let p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1)) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.textContent = `${p}`;
                btn.className = `page-num-btn${p === currentPage ? ' is-active' : ''}`;
                btn.onclick = () => {
                    currentPage = p;
                    renderFilteredTable();
                };
                paginationNumbers.appendChild(btn);
            } else if (p === currentPage - 2 || p === currentPage + 2) {
                const dots = document.createElement('span');
                dots.className = 't-label-md text-muted';
                dots.style.padding = '0 4px';
                dots.textContent = '…';
                paginationNumbers.appendChild(dots);
            }
        }
    }

    // =================================================================
    // DELETE RECORD
    // =================================================================

    async function deleteHistoryRecord(id, rowElement, delBtn) {
        if (!confirm(`Hapus catatan pemeriksaan #${id}?`)) return;
        if (delBtn) delBtn.disabled = true;

        try {
            const token = Auth.getToken();
            const res = await fetch(`${CONFIG.API_BASE_URL}/history/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const text = await res.text();
            let data = {};
            try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan JSON valid.'); }
            if (!res.ok) throw new Error(data.message || 'Gagal menghapus riwayat.');

            // Clear stale sessionStorage if it holds the deleted record
            try {
                const cached = JSON.parse(sessionStorage.getItem('somat_active_result') || 'null');
                if (cached && (cached.id === id || cached.history_id === id)) {
                    sessionStorage.removeItem('somat_active_result');
                }
            } catch (_) {}

            rowElement.style.opacity = '0';
            rowElement.style.transition = 'opacity 180ms ease';

            setTimeout(() => {
                allHistoryItems = allHistoryItems.filter((item) => item.id !== id);
                updateSummaryCounters();
                renderFilteredTable();
            }, 180);
        } catch (err) {
            if (delBtn) delBtn.disabled = false;
            showErrorBanner(`Gagal menghapus catatan #${id}: ${err.message}`);
        }
    }
});
