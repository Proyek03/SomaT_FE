/**
 * SomaT - Modern History Controller
 * Handles historical tomato leaf inspection data, filtering, search, pagination, and deletion.
 */

document.addEventListener('DOMContentLoaded', () => {
    Auth.requireAuth();

    // User greeting & Logout
    const userNameSpan = document.getElementById('userName');
    const user = Auth.getUser();
    if (userNameSpan && user) {
        userNameSpan.innerText = user.name || 'Petani Hebat';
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
    const historyTable = document.getElementById('historyTable');
    const historyTableBody = document.getElementById('historyTableBody');

    const paginationFooter = document.getElementById('paginationFooter');
    const pageShowingText = document.getElementById('pageShowingText');
    const pageTotalText = document.getElementById('pageTotalText');
    const prevPageBtn = document.getElementById('prevPageBtn');
    const nextPageBtn = document.getElementById('nextPageBtn');
    const paginationNumbers = document.getElementById('paginationNumbers');

    // State Variables
    let allHistoryItems = [];
    let currentFilter = 'all';
    let currentPage = 1;
    const itemsPerPage = 9;

    // Friendly mappings matching user's official scientific & farmer nomenclature
    function friendlyDiseaseInfo(name, item) {
        const s = String(name || '').toLowerCase();
        // 1. Non plant
        if (item && item.overall_status === 'REJECTED_NON_PLANT') {
            return {
                title: "Tidak Dikenali Model",
                subtitle: "Bukan Daun Tanaman Tomat"
            };
        }
        // 2. Kanopi rimbun sehat tanpa box (NO_BOX)
        if (item && item.branch === 'NO_BOX') {
            return {
                title: "Healthy",
                subtitle: "Diagnosis Awal: Sehat (Bebas Gejala)"
            };
        }
        // 3. Daun dengan kotak YOLO tapi lesi belum terverifikasi sah (acceptedCount === 0)
        if (item && item.branch === 'BOX' && (item.accepted_count || 0) === 0) {
            return {
                title: "Perlu Pemeriksaan Lapangan",
                subtitle: "Diagnosis Awal: Gejala Belum Terkonfirmasi"
            };
        }
        // 4. Low quality foto
        if (item && item.overall_status === 'LOW_QUALITY') {
            return {
                title: "Tidak Dikenali Model",
                subtitle: "Foto buram atau di luar distribusi data"
            };
        }
        // 1. Early Blight (Bercak Kering)
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) {
            return {
                title: "Early Blight",
                subtitle: "Diagnosis Awal: Bercak kering (A. solani)"
            };
        }
        // 2. Late Blight (Busuk Daun)
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) {
            return {
                title: "Late Blight",
                subtitle: "Diagnosis Awal: Busuk daun (P. infestans)"
            };
        }
        // 3. Leaf Mold (Kapang Daun)
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) {
            return {
                title: "Leaf Mold",
                subtitle: "Diagnosis Awal: Kapang daun (P. fulva)"
            };
        }
        // 4. Bacterial Spot (Bercak Bakteri)
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) {
            return {
                title: "Bacterial Spot",
                subtitle: "Diagnosis Awal: Bercak bakteri (Xanthomonas)"
            };
        }
        // 5. Healthy (Sehat)
        if (s.includes('healthy') || s.includes('sehat')) {
            return {
                title: "Healthy",
                subtitle: "Diagnosis Awal: Sehat (Bebas Gejala)"
            };
        }
        return {
            title: name,
            subtitle: "Pemeriksaan Tanaman"
        };
    }

    function isSupported(item) {
        if (item.overall_status === 'REJECTED_NON_PLANT') return false;
        if (item.branch === 'NO_BOX') return true;
        if ((item.accepted_count || 0) > 0) return true;
        return item.overall_status === 'SUPPORTED_AGREEMENT' || item.overall_status === 'KNOWN';
    }

    function isReview(item) {
        if (item.overall_status === 'REJECTED_NON_PLANT') return false;
        if (item.branch === 'NO_BOX') return false;
        return (item.accepted_count || 0) === 0 && (item.review_count || 0) > 0;
    }

    // =================================================================
    // LOAD HISTORY DATA
    // =================================================================

    loadHistory();

    async function loadHistory() {
        if (loadingState) loadingState.classList.remove('hidden');
        if (emptyState) emptyState.classList.add('hidden');
        if (historyTable) historyTable.classList.add('hidden');
        if (paginationFooter) paginationFooter.classList.add('hidden');
        if (historyTableBody) historyTableBody.innerHTML = '';

        try {
            const token = Auth.getToken();
            if (!token) throw new Error('Sesi Anda telah berakhir. Silakan login kembali.');

            const res = await fetch(`${CONFIG.API_BASE_URL}/history`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const text = await res.text();
            let data = {};
            try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan format JSON valid'); }

            if (!res.ok) {
                throw new Error(data.message || 'Gagal memuat catatan riwayat.');
            }

            allHistoryItems = data.data || [];
            updateSummaryCounters();
            renderFilteredTable();
        } catch (err) {
            console.error('Error load history:', err);
            if (emptyState) {
                emptyState.classList.remove('hidden');
                emptyState.querySelector('span.font-headline-sm').innerText = 'Gagal Memuat Riwayat';
                emptyState.querySelector('p').innerText = err.message || 'Tidak dapat terhubung ke server backend.';
            }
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
        if (totalCheckedCount) totalCheckedCount.innerText = `${total}`;
        if (totalCheckedSubtitle) {
            totalCheckedSubtitle.innerText = total > 0 
                ? 'Semua data pemeriksaan tersimpan rapi' 
                : 'Belum ada data pemeriksaan';
        }

        const supportedCount = allHistoryItems.filter(isSupported).length;
        const reviewCount = allHistoryItems.length - supportedCount;

        if (filterAllBtn) filterAllBtn.innerText = `Semua Catatan (${total})`;
        if (filterSupportedBtn) filterSupportedBtn.innerText = `Meyakinkan (${supportedCount})`;
        if (filterReviewBtn) filterReviewBtn.innerText = `Perlu Dicek (${reviewCount})`;
    }

    // =================================================================
    // FILTER & SEARCH LOGIC
    // =================================================================

    function getFilteredItems() {
        const query = (historySearchInput ? historySearchInput.value : '').toLowerCase().trim();

        return allHistoryItems.filter(item => {
            // 1. Status Filter
            if (currentFilter === 'supported' && !isSupported(item)) return false;
            if (currentFilter === 'review' && isSupported(item)) return false;

            // 2. Query Search Filter
            if (query) {
                const info = friendlyDiseaseInfo(item.final_diagnosis, item);
                const titleMatch = info.title.toLowerCase().includes(query);
                const subtitleMatch = info.subtitle.toLowerCase().includes(query);
                const diagMatch = (item.final_diagnosis || '').toLowerCase().includes(query);
                const statusMatch = (item.overall_status || '').toLowerCase().includes(query);

                const dateStr = new Date(item.created_at).toLocaleString('id-ID', {
                    dateStyle: 'medium',
                    timeStyle: 'short'
                }).toLowerCase();
                const dateMatch = dateStr.includes(query);

                if (!titleMatch && !subtitleMatch && !diagMatch && !statusMatch && !dateMatch) {
                    return false;
                }
            }
            return true;
        });
    }

    function setFilterActive(activeBtn, type) {
        currentFilter = type;
        currentPage = 1;

        [filterAllBtn, filterSupportedBtn, filterReviewBtn].forEach(b => {
            if (!b) return;
            if (b === activeBtn) {
                b.className = 'filter-chip px-space-md py-2 rounded-lg font-label-md text-label-md bg-primary text-on-primary shadow-sm transition';
            } else {
                b.className = 'filter-chip px-space-md py-2 rounded-lg font-label-md text-label-md bg-surface-container-low text-on-surface-variant hover:text-on-surface transition';
            }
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
                historyTableBody.innerHTML = `<tr><td colspan="6" class="py-space-xl text-center text-on-surface-variant font-label-md">Tidak ditemukan catatan yang cocok dengan filter atau kata kunci.</td></tr>`;
            }
            if (paginationFooter) paginationFooter.classList.add('hidden');
            return;
        }

        if (emptyState) emptyState.classList.add('hidden');
        if (historyTable) historyTable.classList.remove('hidden');

        // Pagination calculation
        const totalPages = Math.ceil(total / itemsPerPage);
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIdx = (currentPage - 1) * itemsPerPage;
        const endIdx = Math.min(startIdx + itemsPerPage, total);
        const pageItems = filtered.slice(startIdx, endIdx);

        // Render Rows
        historyTableBody.innerHTML = '';
        pageItems.forEach(item => {
            const tr = createHistoryRow(item);
            historyTableBody.appendChild(tr);
        });

        // Update Pagination Footer
        if (paginationFooter) {
            paginationFooter.classList.remove('hidden');
            if (pageShowingText) pageShowingText.innerText = `${startIdx + 1} - ${endIdx}`;
            if (pageTotalText) pageTotalText.innerText = `${total}`;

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
        tr.className = 'history-row hover:bg-surface-container-low/50 transition duration-150 border-b border-surface-container-high/40';

        const info = friendlyDiseaseInfo(item.final_diagnosis, item);
        const supported = isSupported(item);
        const isLowQuality = item.overall_status === 'LOW_QUALITY' || item.overall_status === 'UNKNOWN' || item.overall_status === 'REJECTED_NON_PLANT';

        // Image URL
        const imageUrl = item.image_path.startsWith('http') 
            ? item.image_path 
            : `${CONFIG.BACKEND_URL}${item.image_path}`;

        // Date formatting
        const dt = new Date(item.created_at);
        const dateStr = dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        const timeStr = dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

        // Status badge matching index & detail legends
        let statusBadgeHtml = '';
        if (item.overall_status === 'REJECTED_NON_PLANT') {
            statusBadgeHtml = `
                <span class="inline-flex items-center gap-1.5 px-space-sm py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-semibold">
                    <span class="w-1.5 h-1.5 rounded-full bg-outline"></span>
                    Tidak Dikenali
                </span>
            `;
        } else if (supported) {
            statusBadgeHtml = `
                <span class="inline-flex items-center gap-1.5 px-space-sm py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-semibold">
                    <span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
                    Meyakinkan
                </span>
            `;
        } else {
            statusBadgeHtml = `
                <span class="inline-flex items-center gap-1.5 px-space-sm py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold">
                    <span class="w-1.5 h-1.5 rounded-full bg-tertiary-container"></span>
                    Perlu Dicek
                </span>
            `;
        }

        // Leaf condition summary (Kolom: Kondisi Daun)
        const accepted = item.accepted_count || 0;
        const review = item.review_count || 0;
        let leafSummaryHtml = '';
        if (item.overall_status === 'REJECTED_NON_PLANT') {
            leafSummaryHtml = `
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-medium">
                    <span class="w-1.5 h-1.5 rounded-full bg-outline"></span>
                    Non-Tanaman
                </span>
            `;
        } else if (item.branch === 'NO_BOX') {
            leafSummaryHtml = `
                <span class="px-2.5 py-1 rounded-lg bg-secondary-fixed/50 text-on-secondary-fixed-variant font-label-sm text-label-sm font-medium">
                    Bebas Gejala Penyakit
                </span>
            `;
        } else if (item.branch === 'BOX') {
            leafSummaryHtml = `
                <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-lg bg-secondary-fixed/50 text-on-secondary-fixed-variant font-label-sm text-label-sm font-medium">${accepted} Meyakinkan</span>
                    <span class="text-outline text-xs">•</span>
                    <span class="px-2 py-0.5 rounded-lg bg-tertiary-fixed/50 text-on-tertiary-fixed-variant font-label-sm text-label-sm font-medium">${review} Perlu Dicek</span>
                </div>
            `;
        } else {
            leafSummaryHtml = `
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-medium">
                    <span class="w-1.5 h-1.5 rounded-full bg-outline"></span>
                    Tidak Dikenali Model
                </span>
            `;
        }

        tr.innerHTML = `
            <td class="py-space-md px-space-lg align-middle">
                <div class="w-14 h-14 rounded-xl overflow-hidden shadow-sm bg-surface-container flex-shrink-0">
                    <img class="w-full h-full object-cover" src="${imageUrl}" alt="${info.title}" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'56\' height=\'56\' fill=\'%23ccc\'><rect width=\'56\' height=\'56\'/></svg>'">
                </div>
            </td>
            <td class="py-space-md px-space-lg align-middle">
                <div class="flex flex-col">
                    <span class="font-headline-sm text-headline-sm text-on-surface font-semibold">${info.title}</span>
                    <span class="font-body-sm text-body-sm text-outline mt-0.5">${info.subtitle}</span>
                </div>
            </td>
            <td class="py-space-md px-space-lg align-middle">
                ${statusBadgeHtml}
            </td>
            <td class="py-space-md px-space-lg align-middle">
                ${leafSummaryHtml}
            </td>
            <td class="py-space-md px-space-lg align-middle whitespace-nowrap">
                <div class="flex flex-col">
                    <span class="font-label-lg text-label-lg text-on-surface">${dateStr}</span>
                    <span class="font-body-sm text-body-sm text-outline">${timeStr}</span>
                </div>
            </td>
            <td class="py-space-md px-space-lg align-middle text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                    <a href="detail.html?id=${item.id}" class="px-space-md py-1.5 rounded-xl bg-primary-container text-on-primary-container font-label-md text-label-md hover:bg-primary transition shadow-sm flex items-center gap-1 text-decoration-none">
                        <span>Lihat Hasil</span>
                        <span class="material-symbols-outlined text-[16px]">chevron_right</span>
                    </a>
                    <button type="button" class="p-1.5 rounded-xl text-outline hover:text-tertiary hover:bg-surface-container transition del-btn" data-id="${item.id}" title="Hapus catatan">
                        <span class="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                </div>
            </td>
        `;

        const delBtn = tr.querySelector('.del-btn');
        if (delBtn) {
            delBtn.addEventListener('click', () => deleteHistoryRecord(item.id, tr));
        }

        return tr;
    }

    function renderPaginationNumbers(totalPages) {
        if (!paginationNumbers) return;
        paginationNumbers.innerHTML = '';

        for (let p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1)) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.innerText = `${p}`;
                if (p === currentPage) {
                    btn.className = 'w-8 h-8 rounded-xl bg-primary text-on-primary font-label-md text-label-md flex items-center justify-center shadow-sm';
                } else {
                    btn.className = 'w-8 h-8 rounded-xl bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high font-label-md text-label-md flex items-center justify-center transition';
                }
                btn.onclick = () => {
                    currentPage = p;
                    renderFilteredTable();
                };
                paginationNumbers.appendChild(btn);
            } else if (p === currentPage - 2 || p === currentPage + 2) {
                const dots = document.createElement('span');
                dots.className = 'w-6 text-center text-outline font-label-md';
                dots.innerText = '...';
                paginationNumbers.appendChild(dots);
            }
        }
    }

    // =================================================================
    // DELETE RECORD
    // =================================================================

    async function deleteHistoryRecord(id, rowElement) {
        if (!confirm('Apakah Anda yakin ingin menghapus data riwayat diagnosa ini?')) return;

        try {
            const token = Auth.getToken();
            const res = await fetch(`${CONFIG.API_BASE_URL}/history/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const text = await res.text();
            let data = {};
            try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan JSON valid'); }
            if (!res.ok) throw new Error(data.message || 'Gagal menghapus riwayat');

            // Animate row removal
            rowElement.style.opacity = '0';
            rowElement.style.transform = 'translateX(20px)';
            rowElement.style.transition = 'all 0.3s ease';

            setTimeout(() => {
                allHistoryItems = allHistoryItems.filter(item => item.id !== id);
                updateSummaryCounters();
                renderFilteredTable();
            }, 300);

        } catch (err) {
            alert('Gagal menghapus catatan: ' + err.message);
        }
    }
});
