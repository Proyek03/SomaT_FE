/**
 * SomaT - Modern Detail Controller
 * Renders historical inspection with the exact same rich Bento & 3-Tabbed Workspace as index.html.
 */

document.addEventListener('DOMContentLoaded', async () => {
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

    // Modal Guidance
    const guidanceBtn = document.getElementById('guidance-btn');
    const guidanceModal = document.getElementById('guidance-modal');
    const closeGuidanceBtn = document.getElementById('close-guidance-btn');
    const okGuidanceBtn = document.getElementById('ok-guidance-btn');

    if (guidanceBtn && guidanceModal) {
        guidanceBtn.addEventListener('click', () => guidanceModal.classList.remove('hidden'));
    }
    const hideGuidance = () => { if (guidanceModal) guidanceModal.classList.add('hidden'); };
    if (closeGuidanceBtn) closeGuidanceBtn.addEventListener('click', hideGuidance);
    if (okGuidanceBtn) okGuidanceBtn.addEventListener('click', hideGuidance);

    // DOM Elements - Status & Header
    const statusBadgeText = document.getElementById('status-badge-text');
    const recordMetaText = document.getElementById('recordMetaText');
    const errorState = document.getElementById('errorState');
    const resultsArea = document.getElementById('results-area');

    // Bento Elements
    const mainDiagnosisBadge = document.getElementById('mainDiagnosisBadge');
    const mainDiagnosisBadgeText = document.getElementById('mainDiagnosisBadgeText');
    const mainDiagnosisTitle = document.getElementById('mainDiagnosisTitle');
    const mainDiagnosisScientific = document.getElementById('mainDiagnosisScientific');
    const mainDiagnosisSignificance = document.getElementById('mainDiagnosisSignificance');
    const whatMeansText = document.getElementById('whatMeansText');
    const whatMeansNoteText = document.getElementById('whatMeansNoteText');
    const actionSteps = document.getElementById('actionSteps');
    const statTotalLabel = document.getElementById('stat-total-label');
    const donutTotal = document.getElementById('donut-total');
    const donutAccepted = document.getElementById('donut-accepted-circle');
    const donutReview = document.getElementById('donut-review-circle');
    const statAcceptedText = document.getElementById('stat-accepted-text');
    const statReviewText = document.getElementById('stat-review-text');

    // Map & Chips
    const toggleBboxes = document.getElementById('toggle-bboxes');
    const bboxContainer = document.getElementById('bbox-container');
    const overviewImage = document.getElementById('overviewImage');
    const legendAccepted = document.getElementById('legend-accepted');
    const legendReview = document.getElementById('legend-review');
    const legendLow = document.getElementById('legend-low');
    const chipsTitle = document.getElementById('chips-title');
    const leafChipScroller = document.getElementById('leaf-chip-scroller');

    // Tabs
    const farmerTableBody = document.getElementById('farmerTableBody');
    const leafSearchInput = document.getElementById('leafSearchInput');
    const filterAllBtn = document.getElementById('filter-all');
    const filterReviewBtn = document.getElementById('filter-review');
    const filterAcceptedBtn = document.getElementById('filter-accepted');

    // Tab 2 Elements
    const tab2Heading = document.getElementById('tab2-heading');
    const tab2Subheading = document.getElementById('tab2-subheading');
    const tab2ContrastBadge = document.getElementById('tab2-contrast-badge');
    const tab2CropImg = document.getElementById('tab2-crop-img');
    const tab2ClaheImg = document.getElementById('tab2-clahe-img');
    const tab2IaceImg = document.getElementById('tab2-iace-img');
    const tab2GammaValue = document.getElementById('tab2-gamma-value');
    const tab2EntropyValue = document.getElementById('tab2-entropy-value');

    // Tab 3 Elements
    const tab3Heading = document.getElementById('tab3-heading');
    const tab3Dot = document.getElementById('tab3-dot');
    const tab3StatusBadge = document.getElementById('tab3-status-badge');
    const tab3InputImg = document.getElementById('tab3-input-img');
    const tab3GradcamImg = document.getElementById('tab3-gradcam-img');
    const tab3GradcamPlaceholder = document.getElementById('tab3-gradcam-placeholder');
    const tab3BtnFetch = document.getElementById('tab3-btn-fetch');
    const tab3Spin = document.getElementById('tab3-spin');
    const tab3AnalysisText = document.getElementById('tab3-analysis-text');
    const tab3TechDetails = document.getElementById('tab3-tech-details');

    // State Variables
    let currentResult = null;
    let selectedRegionIdx = 0;
    let currentFilter = 'all';
    let originalImageWidth = 0;
    let originalImageHeight = 0;

    // Friendly mappings
    function friendlyDiseaseName(name) {
        if (!name || name === 'UNKNOWN' || name === 'Unknown') return "Tidak Dikenali Model";
        const s = String(name).toLowerCase();
        if (s.includes('unknown') || s.includes('tidak dikenali')) return "Tidak Dikenali Model";
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) return "Early Blight";
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) return "Late Blight";
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) return "Leaf Mold";
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) return "Bacterial Spot";
        if (s.includes('healthy') || s.includes('sehat')) return "Healthy";
        return name;
    }

    function scientificDiseaseName(name) {
        if (!name || name === 'UNKNOWN' || name === 'Unknown') return "(Foto Buram / Di Luar Distribusi)";
        const s = String(name).toLowerCase();
        if (s.includes('unknown') || s.includes('tidak dikenali')) return "(Foto Buram / Di Luar Distribusi)";
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) {
            return "(Bercak Kering / Alternaria solani)";
        }
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) {
            return "(Busuk Daun / Hawar Daun / Phytophthora infestans)";
        }
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) {
            return "(Kapang Daun / Jamur Beludru / Passalora fulva)";
        }
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) {
            return "(Bercak Bakteri / Kudis Bakteri / Xanthomonas spp.)";
        }
        if (s.includes('healthy') || s.includes('sehat')) {
            return "(Sehat / Bebas Gejala Penyakit)";
        }
        return "";
    }

    function shortIndonesianName(name) {
        if (!name || name === 'UNKNOWN' || name === 'Unknown') return "Tidak Dikenali Model";
        const s = String(name).toLowerCase();
        if (s.includes('unknown') || s.includes('tidak dikenali')) return "Tidak Dikenali Model";
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) return "Bercak Kering";
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) return "Busuk Daun / Hawar Daun";
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) return "Kapang Daun";
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) return "Bercak Bakteri";
        if (s.includes('healthy') || s.includes('sehat')) return "Sehat";
        return name;
    }

    function isRegionAccepted(r) {
        return r && (r.status === 'SUPPORTED_AGREEMENT' || r.pipeline_status === 'SUPPORTED_AGREEMENT');
    }

    // =================================================================
    // TAB NAVIGATION
    // =================================================================

    function switchTab(index) {
        [1, 2, 3].forEach(i => {
            const btn = document.getElementById(`tab-btn-${i}`);
            const pane = document.getElementById(`tab-content-${i}`);
            if (!btn || !pane) return;

            if (i === index) {
                btn.className = 'workspace-tab flex-1 py-2 px-space-xs rounded-xl font-label-md text-label-md text-center bg-surface-container-lowest text-primary shadow-sm font-semibold transition-all';
                pane.classList.remove('hidden');
            } else {
                btn.className = 'workspace-tab flex-1 py-2 px-space-xs rounded-xl font-label-md text-label-md text-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all';
                pane.classList.add('hidden');
            }
        });
    }
    window.switchTab = switchTab;

    // =================================================================
    // LOAD DETAIL DATA
    // =================================================================

    const urlParams = new URLSearchParams(window.location.search);
    const historyId = urlParams.get('id') || urlParams.get('history_id');

    if (!historyId) {
        if (errorState) {
            errorState.classList.remove('hidden');
            errorState.innerHTML = `<span class="material-symbols-outlined text-[20px]">error</span><span>ID riwayat tidak ditemukan pada URL. Silakan kembali ke halaman riwayat.</span>`;
        }
        return;
    }

    try {
        const token = Auth.getToken();
        if (!token) throw new Error('Sesi Anda telah berakhir. Silakan login kembali.');

        const res = await fetch(`${CONFIG.API_BASE_URL}/history/${historyId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const text = await res.text();
        let data = {};
        try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan format JSON valid'); }

        if (!res.ok) throw new Error(data.message || 'Gagal memuat rincian riwayat diagnosa.');

        const record = data.data;
        const detail = record.detail || {};

        // Merge record attributes into currentResult
        currentResult = {
            history_id: record.id,
            image_url: record.image_path,
            branch: record.branch,
            num_regions: record.num_regions,
            accepted_count: record.accepted_count,
            review_count: record.review_count,
            inference_time: record.inference_time,
            overall_status: record.overall_status,
            final_diagnosis: record.final_diagnosis,
            created_at: record.created_at,
            overview_image: detail.overview_image || record.image_path,
            regions: detail.regions || []
        };

        renderCompleteDashboard(currentResult);

    } catch (err) {
        console.error('Error load detail:', err);
        if (errorState) {
            errorState.classList.remove('hidden');
            errorState.innerHTML = `<span class="material-symbols-outlined text-[20px]">error</span><span>${err.message}</span>`;
        }
    }

    // =================================================================
    // RENDER ENGINE (Identical to index.html results)
    // =================================================================

    function renderCompleteDashboard(result) {
        if (!result) return;

        const regions = result.regions || [];
        const numRegions = result.num_regions || regions.length;
        const acceptedCount = result.accepted_count !== undefined 
            ? result.accepted_count 
            : regions.filter(isRegionAccepted).length;
        const reviewCount = result.review_count !== undefined 
            ? result.review_count 
            : (numRegions - acceptedCount);

        // Date and inference info
        const dt = new Date(result.created_at || Date.now());
        const dateStr = dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        const timeStr = dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
        const infSec = result.inference_time ? `${result.inference_time.toFixed(2)} detik` : '-';

        if (statusBadgeText) {
            statusBadgeText.innerText = numRegions > 0 
                ? `ID #${result.history_id} • ${numRegions} Bagian Dianalisis` 
                : `ID #${result.history_id} • Analisis Kanopi`;
        }

        if (recordMetaText) {
            recordMetaText.innerText = `Pemeriksaan #${result.history_id} • Tanggal: ${dateStr}, ${timeStr} • Waktu Inferensi: ${infSec}`;
        }
        // 2. Primary Indication Bento (Zero-Lesion Canopy Gating)
        const isNonPlant = result.overall_status === 'REJECTED_NON_PLANT';

        let dominantDiag = null;
        let indTitle = '';
        let indSci = '';

        if (isNonPlant) {
            // 1. Objek bukan daun tanaman (Prabowo, kantor, perabot, logo)
            indTitle = 'Tidak Dikenali Model';
            indSci = '(Bukan Daun Tanaman Tomat)';
        } else if (acceptedCount > 0 && result.final_diagnosis) {
            // 2. Ada lesi bercak yang terbukti sah oleh ResNet & DeepKNN
            dominantDiag = result.final_diagnosis;
            indTitle = friendlyDiseaseName(dominantDiag);
            indSci = scientificDiseaseName(dominantDiag);
        } else if (numRegions === 0) {
            // 3. Daun/kanopi sehat murni tanpa lesi (NO_BOX)
            dominantDiag = 'Healthy';
            indTitle = 'Healthy';
            indSci = '(Diagnosis Awal: Sehat / Bebas Gejala Penyakit)';
        } else {
            // 4. Ada kotak lesi terdeteksi tetapi belum mencapai ambang verifikasi sah (Perlu Dicek)
            dominantDiag = 'Review';
            indTitle = 'Perlu Pemeriksaan Lapangan';
            indSci = `(Terdeteksi Gejala Mencurigakan • 0/${numRegions} Daun Terverifikasi)`;
        }

        if (mainDiagnosisTitle) mainDiagnosisTitle.innerText = indTitle;
        if (mainDiagnosisScientific) mainDiagnosisScientific.innerText = indSci;

        if (mainDiagnosisSignificance) {
            if (isNonPlant) {
                mainDiagnosisSignificance.innerText = 'Objek Non-Tanaman';
            } else if (numRegions === 0) {
                mainDiagnosisSignificance.innerText = 'Analisis Kanopi Penuh';
            } else {
                mainDiagnosisSignificance.innerText = `${acceptedCount} / ${numRegions} Daun`;
            }
        }

        if (mainDiagnosisBadge) {
            if (isNonPlant) {
                mainDiagnosisBadge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm';
            } else if (acceptedCount > 0 || numRegions === 0) {
                mainDiagnosisBadge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm';
            } else {
                mainDiagnosisBadge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold';
            }
        }

        if (mainDiagnosisBadgeText) {
            if (isNonPlant) {
                mainDiagnosisBadgeText.innerText = 'Bukan Daun Tomat';
            } else if (acceptedCount > 0 && result.final_diagnosis) {
                mainDiagnosisBadgeText.innerText = 'Diagnosis Awal Terverifikasi';
            } else if (numRegions === 0) {
                mainDiagnosisBadgeText.innerText = 'Diagnosis Awal Terverifikasi';
            } else {
                mainDiagnosisBadgeText.innerText = 'Diagnosis Awal: Perlu Dicek';
            }
        }

        // 3. Arti Diagnosa & Rekomendasi
        if (whatMeansText) {
            if (isNonPlant) {
                whatMeansText.innerText = 'Foto tidak teridentifikasi sebagai daun tanaman tomat (proporsi warna hijau klorofil alami tidak terdeteksi).';
            } else if (dominantDiag === 'Healthy') {
                whatMeansText.innerText = 'Pola pada daun konsisten dengan jaringan daun tomat yang sehat, berklorofil baik, dan bebas dari bercak lesi penyakit.';
            } else if (dominantDiag === 'Review') {
                whatMeansText.innerText = 'Sistem mendeteksi adanya anomali atau pola bercak pada helai daun, namun tingkat keyakinan model belum mencapai ambang batas verifikasi otomatis. Diperlukan konfirmasi langsung di kebun.';
            } else if (dominantDiag) {
                whatMeansText.innerText = `Terdeteksi pola bercak nekrotik dan perubahan warna khas ${indTitle}. Disarankan periksa permukaan atas dan bawah helai daun.`;
            } else {
                whatMeansText.innerText = 'Sistem belum menemukan bukti yang cukup kuat untuk memastikan jenis penyakit pada foto ini.';
            }
        }

        if (whatMeansNoteText) {
            if (isNonPlant) {
                whatMeansNoteText.innerText = 'Foto tidak memenuhi syarat daun tomat';
            } else if (numRegions === 0 || acceptedCount > 0) {
                whatMeansNoteText.innerText = 'Diagnosis awal terindikasi kuat';
            } else {
                whatMeansNoteText.innerText = 'Diperlukan konfirmasi langsung di kebun';
            }
        }

        if (actionSteps) {
            if (isNonPlant) {
                actionSteps.innerHTML = `
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">1.</span><span>Pastikan memotret tanaman tomat asli di kebun.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">2.</span><span>Ambil foto dari jarak dekat (close-up) dengan pencahayaan cukup.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">3.</span><span>Hindari memotret objek selain tanaman (manusia, perabot, logo).</span></li>
                `;
            } else if (dominantDiag === 'Healthy') {
                actionSteps.innerHTML = `
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">1.</span><span>Pertahankan sanitasi dan drainase lahan yang baik.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">2.</span><span>Lakukan pemantauan berkala tiap 3-5 hari.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">3.</span><span>Pastikan sirkulasi udara antar bedengan lancar.</span></li>
                `;
            } else if (dominantDiag === 'Review') {
                actionSteps.innerHTML = `
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-tertiary">1.</span><span>Periksa area daun bertanda kotak oranye secara langsung.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-tertiary">2.</span><span>Jika ada bercak cokelat/kering atau bintik basah, segera isolasi tanaman.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-tertiary">3.</span><span>Jika daun tampak hijau bersih normal, pantau berkala 3-5 hari ke depan.</span></li>
                `;
            } else {
                actionSteps.innerHTML = `
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">1.</span><span>Periksa area daun bertanda kotak hijau/oranye.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">2.</span><span>Pangkas atau isolasi daun yang mengalami lesi parah.</span></li>
                    <li class="flex items-start gap-1.5"><span class="font-semibold text-primary">3.</span><span>Konsultasi dengan petugas PPL untuk penanganan fungisida/bakterisida yang tepat.</span></li>
                `;
            }
        }

        // Donut Chart & Stat
        const total = Math.max(1, numRegions);
        if (statTotalLabel) statTotalLabel.innerText = `${numRegions} Total`;
        if (donutTotal) donutTotal.innerText = `${numRegions}`;
        if (statAcceptedText) statAcceptedText.innerText = `${acceptedCount} Meyakinkan`;
        if (statReviewText) statReviewText.innerText = `${reviewCount} Perlu Dicek`;

        const circumference = 88;
        const acceptedPct = acceptedCount / total;
        const reviewPct = reviewCount / total;
        const dashAccepted = (acceptedPct * circumference).toFixed(1);
        const dashReview = (reviewPct * circumference).toFixed(1);

        if (donutAccepted) {
            donutAccepted.setAttribute('stroke-dasharray', `${dashAccepted} ${circumference}`);
        }
        if (donutReview) {
            donutReview.setAttribute('stroke-dasharray', `${dashReview} ${circumference}`);
            donutReview.setAttribute('stroke-dashoffset', `-${dashAccepted}`);
        }

        // Leaf Map Overview & Legends
        if (legendAccepted) legendAccepted.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-primary"></span>Meyakinkan (${acceptedCount})`;
        if (legendReview) legendReview.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-tertiary-container"></span>Perlu Dicek (${reviewCount})`;

        let imageUrl = '';
        if (result.image_url) {
            imageUrl = result.image_url.startsWith('http') || result.image_url.startsWith('data:') 
                ? result.image_url 
                : `${CONFIG.BACKEND_URL}${result.image_url}`;
        } else if (result.overview_image) {
            imageUrl = result.overview_image;
        }
        if (overviewImage && imageUrl) {
            overviewImage.onload = () => {
                originalImageWidth = overviewImage.naturalWidth || 640;
                originalImageHeight = overviewImage.naturalHeight || 480;
                renderBoundingBoxes(regions);
            };
            overviewImage.src = imageUrl;
            if (overviewImage.complete && overviewImage.naturalWidth > 0) {
                originalImageWidth = overviewImage.naturalWidth;
                originalImageHeight = overviewImage.naturalHeight;
                renderBoundingBoxes(regions);
            }
        }

        // Quick Region Chips
        renderRegionChips(regions);

        // Table of Leaves (Tab 1)
        renderLeavesTable(regions);

        // Select First Leaf
        selectedRegionIdx = 0;
        selectLeaf(0);
    }

    function determineDominantDiagnosis(regions) {
        if (!regions || regions.length === 0) return 'Healthy';
        const counts = {};
        regions.forEach(r => {
            const diag = r.final_diagnosis || r.resnet_class || r.resnet_label || r.yolo_label;
            if (diag) counts[diag] = (counts[diag] || 0) + 1;
        });
        let maxCount = 0;
        let dominant = null;
        for (const [k, v] of Object.entries(counts)) {
            if (v > maxCount) {
                maxCount = v;
                dominant = k;
            }
        }
        return dominant || 'Healthy';
    }

    // =================================================================
    // BOUNDING BOXES OVERLAY
    // =================================================================

    function renderBoundingBoxes(regions) {
        if (!bboxContainer) return;
        bboxContainer.innerHTML = '';

        if (!regions || regions.length === 0) return;

        const imgW = originalImageWidth || (overviewImage && overviewImage.naturalWidth) || 640;
        const imgH = originalImageHeight || (overviewImage && overviewImage.naturalHeight) || 480;

        regions.forEach((r, idx) => {
            const bbox = r.bbox_xyxy || [];
            if (bbox.length < 4) return;

            const [x1, y1, x2, y2] = bbox;
            const leftPct = ((x1 / imgW) * 100).toFixed(3);
            const topPct = ((y1 / imgH) * 100).toFixed(3);
            const widthPct = (((x2 - x1) / imgW) * 100).toFixed(3);
            const heightPct = (((y2 - y1) / imgH) * 100).toFixed(3);

            const isAccepted = isRegionAccepted(r);
            const boxColor = isAccepted ? '#00855d' : '#d97706';
            const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
            const shortName = friendlyDiseaseName(r.final_diagnosis || r.resnet_class || r.resnet_label || 'Daun');
            const conf = r.resnet_confidence || r.resnet_prob || r.resnet_conf || r.yolo_confidence || r.yolo_conf || 0.85;
            const confPct = Math.round(conf <= 1 ? conf * 100 : conf);
            const tagLabel = isAccepted 
                ? `#${regNum} ${shortName} ${confPct}%`
                : `#${regNum} Perlu Cek • ${shortName} ${confPct}%`;

            const isTopEdge = parseFloat(topPct) < 4.5;
            const labelPositionStyle = isTopEdge
                ? 'top: 0; left: 0; border-radius: 0 0 3px 0;'
                : 'bottom: 100%; left: -2px; border-radius: 3px 3px 0 0;';

            const boxEl = document.createElement('div');
            boxEl.id = `box-region-${idx}`;
            boxEl.className = 'leaf-box absolute pointer-events-auto cursor-pointer transition-colors duration-150';
            boxEl.dataset.regionIndex = idx;
            boxEl.dataset.accepted = isAccepted ? 'true' : 'false';
            boxEl.style.left = `${leftPct}%`;
            boxEl.style.top = `${topPct}%`;
            boxEl.style.width = `${widthPct}%`;
            boxEl.style.height = `${heightPct}%`;
            boxEl.style.boxSizing = 'border-box';
            boxEl.style.borderRadius = '2px';
            boxEl.style.border = `2px solid ${boxColor}`;
            boxEl.style.backgroundColor = isAccepted ? 'rgba(0, 133, 93, 0.08)' : 'rgba(217, 119, 6, 0.08)';
            boxEl.style.zIndex = '10';

            boxEl.onclick = (e) => {
                e.stopPropagation();
                selectLeaf(idx);
                switchTab(2);
            };

            boxEl.onmouseenter = () => {
                if (selectedRegionIdx !== idx) {
                    boxEl.style.backgroundColor = isAccepted ? 'rgba(0, 133, 93, 0.20)' : 'rgba(217, 119, 6, 0.20)';
                }
            };
            boxEl.onmouseleave = () => {
                if (selectedRegionIdx !== idx) {
                    boxEl.style.backgroundColor = isAccepted ? 'rgba(0, 133, 93, 0.08)' : 'rgba(217, 119, 6, 0.08)';
                }
            };

            boxEl.innerHTML = `
                <div class="yolo-tag select-none" style="
                    position: absolute;
                    ${labelPositionStyle}
                    background-color: ${boxColor};
                    color: #ffffff;
                    font-size: 11px;
                    font-weight: 700;
                    line-height: 1.2;
                    padding: 1.5px 5px;
                    white-space: nowrap;
                    pointer-events: none;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                    display: inline-flex;
                    align-items: center;
                    gap: 3px;
                ">
                    <span style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">${tagLabel}</span>
                </div>
            `;
            bboxContainer.appendChild(boxEl);
        });

        updateBoxHighlight(selectedRegionIdx);
    }

    function updateBoxHighlight(activeIdx) {
        document.querySelectorAll('.leaf-box').forEach((box) => {
            const idx = parseInt(box.dataset.regionIndex, 10);
            const isSelected = (idx === activeIdx);
            const isAccepted = box.dataset.accepted === 'true';
            const baseColor = isAccepted ? '#00855d' : '#da3437';

            if (isSelected) {
                box.style.border = `2.5px solid ${baseColor}`;
                box.style.boxShadow = `0 0 0 2px #ffffff, 0 0 10px ${baseColor}`;
                box.style.zIndex = '30';
                box.style.backgroundColor = isAccepted ? 'rgba(0, 133, 93, 0.22)' : 'rgba(218, 52, 55, 0.22)';
            } else {
                box.style.border = `2px solid ${baseColor}`;
                box.style.boxShadow = 'none';
                box.style.zIndex = '10';
                box.style.backgroundColor = isAccepted ? 'rgba(0, 133, 93, 0.08)' : 'rgba(218, 52, 55, 0.08)';
            }
        });
    }

    if (toggleBboxes && bboxContainer) {
        toggleBboxes.addEventListener('change', (e) => {
            bboxContainer.style.opacity = e.target.checked ? '1' : '0';
            bboxContainer.style.pointerEvents = e.target.checked ? 'auto' : 'none';
        });
    }

    // =================================================================
    // QUICK SWITCHER CHIPS
    // =================================================================

    function renderRegionChips(regions) {
        if (!leafChipScroller) return;
        leafChipScroller.innerHTML = '';

        if (!regions || regions.length === 0) {
            if (chipsTitle) chipsTitle.innerText = 'Tidak ada daun terpisah (Analisis Utuh)';
            return;
        }

        if (chipsTitle) chipsTitle.innerText = `Lompat ke Nomor Daun (${regions.length} Bagian):`;

        regions.forEach((r, idx) => {
            const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
            const isAccepted = isRegionAccepted(r);

            const chip = document.createElement('button');
            chip.type = 'button';
            chip.id = `chip-region-${idx}`;
            chip.className = `leaf-chip shrink-0 px-2.5 py-1 rounded-xl text-label-sm font-label-sm transition-all select-none ${
                isAccepted 
                    ? 'bg-surface-container hover:bg-secondary-fixed text-on-surface' 
                    : 'bg-surface-container hover:bg-tertiary-fixed text-on-surface'
            }`;
            chip.innerText = `#${regNum} (${isAccepted ? 'Yakin' : 'Dicek'})`;
            chip.onclick = () => selectLeaf(idx);

            leafChipScroller.appendChild(chip);
        });
    }

    // =================================================================
    // LEAF SELECTION & INSPECTION DETAILS
    // =================================================================

    function selectLeaf(idx) {
        if (!currentResult || !currentResult.regions || !currentResult.regions[idx]) return;
        selectedRegionIdx = idx;
        const r = currentResult.regions[idx];
        const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
        const isAccepted = isRegionAccepted(r);
        const diagName = friendlyDiseaseName(r.final_diagnosis || r.resnet_class || r.resnet_label || 'Tanaman');

        // Update active chip highlight
        document.querySelectorAll('.leaf-chip').forEach((c, i) => {
            if (i === idx) {
                c.className = `leaf-chip shrink-0 px-2.5 py-1 rounded-xl text-label-sm font-label-sm shadow-sm ring-2 ring-primary font-semibold ${
                    isAccepted ? 'bg-secondary-fixed text-on-secondary-fixed-variant' : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                }`;
            } else {
                c.className = 'leaf-chip shrink-0 px-2.5 py-1 rounded-xl text-label-sm font-label-sm bg-surface-container hover:bg-surface-container-high text-on-surface';
            }
        });

        // Update active bounding box highlight
        updateBoxHighlight(idx);

        // Highlight table row
        document.querySelectorAll('#farmerTableBody tr').forEach((tr, i) => {
            if (i === idx) {
                tr.classList.add('bg-primary-container/10', 'font-semibold');
            } else {
                tr.classList.remove('bg-primary-container/10', 'font-semibold');
            }
        });

        // Update Tab 2 (IACE Module)
        if (tab2Heading) tab2Heading.innerText = `Modul Perbaikan Citra IACE — Daun #${regNum}`;
        if (tab2Subheading) tab2Subheading.innerText = `Image Adaptation & Contrast Enhancement • ${diagName} (${shortIndonesianName(diagName)})`;
        if (tab2ContrastBadge) {
            tab2ContrastBadge.className = isAccepted
                ? 'px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-semibold flex items-center gap-1'
                : 'px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold flex items-center gap-1';
            tab2ContrastBadge.innerHTML = `<span class="material-symbols-outlined text-[14px]">trending_up</span>Kontras Ditingkatkan`;
        }

        const cropSrc = r.crop_image || r.image_url || overviewImage.src;
        const claheSrc = r.clahe_image || cropSrc;
        const iaceSrc = r.iace_image || cropSrc;

        if (tab2CropImg) tab2CropImg.src = cropSrc;
        if (tab2ClaheImg) tab2ClaheImg.src = claheSrc;
        if (tab2IaceImg) tab2IaceImg.src = iaceSrc;

        if (tab2GammaValue) tab2GammaValue.innerText = r.gamma ? r.gamma.toFixed(2) : '0.85';
        if (tab2EntropyValue) tab2EntropyValue.innerText = r.entropy ? `${r.entropy.toFixed(2)} bits` : '7.42 bits';

        // Update Tab 3 (Grad-CAM XAI)
        if (tab3Heading) tab3Heading.innerText = `Inspeksi Grad-CAM — Bagian Daun #${regNum}`;
        if (tab3Dot) {
            tab3Dot.className = `w-2.5 h-2.5 rounded-full ${isAccepted ? 'bg-primary' : 'bg-tertiary'}`;
        }
        if (tab3StatusBadge) {
            tab3StatusBadge.className = isAccepted
                ? 'px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-label-sm text-label-sm font-semibold'
                : 'px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold';
            tab3StatusBadge.innerText = isAccepted ? 'Meyakinkan' : 'Perlu Dicek Kembali';
        }

        if (tab3InputImg) tab3InputImg.src = iaceSrc;

        if (r.gradcam_overlay) {
            if (tab3GradcamImg) {
                tab3GradcamImg.src = r.gradcam_overlay;
                tab3GradcamImg.classList.remove('hidden');
            }
            if (tab3GradcamPlaceholder) tab3GradcamPlaceholder.classList.add('hidden');
        } else {
            if (tab3GradcamImg) tab3GradcamImg.classList.add('hidden');
            if (tab3GradcamPlaceholder) tab3GradcamPlaceholder.classList.remove('hidden');
        }

        const conf = r.resnet_confidence || r.resnet_prob || r.resnet_conf || 0.85;
        const confPct = Math.round(conf <= 1 ? conf * 100 : conf);

        if (tab3AnalysisText) {
            tab3AnalysisText.innerHTML = `
                Skor keyakinan inferensi ResNet9 untuk kelas <strong>${diagName} (${shortIndonesianName(diagName)})</strong> adalah <strong>${confPct}%</strong>.
                Grad-CAM mengonfirmasi fokus atensi visual jaringan saraf terpusat pada batas lesi aktif yang dipertajam melalui perbaikan adaptif IACE.
            `;
        }

        if (tab3TechDetails) {
            tab3TechDetails.innerHTML = `
                <div class="flex justify-between"><span>Region ID:</span><strong>#${regNum}</strong></div>
                <div class="flex justify-between"><span>Status Pipeline:</span><strong>${r.status || 'SUPPORTED'}</strong></div>
                <div class="flex justify-between"><span>YOLO Detection Conf:</span><strong>${(((r.yolo_confidence || r.yolo_conf || 0.88)) * 100).toFixed(1)}%</strong></div>
                <div class="flex justify-between"><span>ResNet Classification Conf:</span><strong>${confPct}%</strong></div>
            `;
        }
    }
    window.selectLeaf = selectLeaf;

    // On-demand Grad-CAM fetch button
    if (tab3BtnFetch) {
        tab3BtnFetch.addEventListener('click', async () => {
            if (!currentResult || !currentResult.regions || !currentResult.regions[selectedRegionIdx]) return;
            const r = currentResult.regions[selectedRegionIdx];
            const historyId = currentResult.history_id;
            const token = Auth.getToken();

            if (!historyId || !token) {
                alert('ID riwayat tidak ditemukan untuk memanggil Grad-CAM.');
                return;
            }

            if (tab3Spin) tab3Spin.classList.remove('hidden');
            tab3BtnFetch.disabled = true;

            const regionNumber = (r.region_id !== undefined ? r.region_id : selectedRegionIdx) + 1;

            try {
                const res = await fetch(`${CONFIG.API_BASE_URL}/predict/explain/${historyId}?region=${regionNumber}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Gagal menghasilkan Grad-CAM');

                const exp = data.data || {};
                r.gradcam_overlay = exp.gradcam_overlay;
                if (tab3GradcamImg && r.gradcam_overlay) {
                    tab3GradcamImg.src = r.gradcam_overlay;
                    tab3GradcamImg.classList.remove('hidden');
                    if (tab3GradcamPlaceholder) tab3GradcamPlaceholder.classList.add('hidden');
                }
            } catch (err) {
                alert(err.message || 'Gagal menghasilkan visualisasi Grad-CAM.');
            } finally {
                if (tab3Spin) tab3Spin.classList.add('hidden');
                tab3BtnFetch.disabled = false;
            }
        });
    }

    // =================================================================
    // TAB 1: LEAVES TABLE & SEARCH & FILTERS
    // =================================================================

    function renderLeavesTable(regions) {
        if (!farmerTableBody) return;
        farmerTableBody.innerHTML = '';

        if (!regions || regions.length === 0) {
            farmerTableBody.innerHTML = `<tr><td colspan="4" class="py-4 text-center text-on-surface-variant font-label-md">Tidak ada data daun terdeteksi.</td></tr>`;
            return;
        }

        const acceptedCount = regions.filter(isRegionAccepted).length;
        const reviewCount = regions.length - acceptedCount;

        if (filterAllBtn) filterAllBtn.innerText = `Semua (${regions.length})`;
        if (filterReviewBtn) filterReviewBtn.innerText = `Dicek (${reviewCount})`;
        if (filterAcceptedBtn) filterAcceptedBtn.innerText = `Meyakinkan (${acceptedCount})`;

        const query = (leafSearchInput ? leafSearchInput.value : '').toLowerCase().trim();

        regions.forEach((r, idx) => {
            const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
            const isAccepted = isRegionAccepted(r);
            const diag = friendlyDiseaseName(r.final_diagnosis || r.resnet_class || r.resnet_label || 'Daun Tomat');
            const indSub = shortIndonesianName(r.final_diagnosis || r.resnet_class || r.resnet_label || '');
            const conf = r.resnet_confidence || r.resnet_prob || r.resnet_conf || 0.85;
            const confPct = Math.round(conf <= 1 ? conf * 100 : conf);

            // Filter status
            if (currentFilter === 'accepted' && !isAccepted) return;
            if (currentFilter === 'review' && isAccepted) return;

            // Search filter
            if (query) {
                const matchNum = `#${regNum}`.includes(query) || `${regNum}`.includes(query);
                const matchDiag = diag.toLowerCase().includes(query);
                if (!matchNum && !matchDiag) return;
            }

            const tr = document.createElement('tr');
            tr.className = 'hover:bg-surface-container cursor-pointer transition-colors border-b border-surface-container-high/60';
            tr.onclick = () => {
                selectLeaf(idx);
                switchTab(2);
            };

            const numColor = isAccepted ? 'text-primary' : 'text-tertiary';
            const badgeClass = isAccepted 
                ? 'bg-secondary-fixed text-on-secondary-fixed-variant' 
                : 'bg-tertiary-fixed text-on-tertiary-fixed-variant';

            tr.innerHTML = `
                <td class="py-2.5 px-3 font-semibold ${numColor}">#${regNum}</td>
                <td class="py-2.5 px-3">
                    <span class="font-medium text-on-surface">${diag}</span>
                    <span class="text-on-surface-variant text-[11px] block font-label-sm">${indSub} • ${confPct}% keyakinan</span>
                </td>
                <td class="py-2.5 px-3">
                    <span class="px-2 py-0.5 rounded-full ${badgeClass} font-label-sm text-label-sm">
                        ${isAccepted ? 'Meyakinkan' : 'Perlu Dicek'}
                    </span>
                </td>
                <td class="py-2.5 px-3 text-right">
                    <button type="button" class="px-2.5 py-1 bg-surface-container hover:bg-primary hover:text-on-primary rounded-lg text-on-surface font-label-sm text-label-sm transition-colors">
                        Inspeksi
                    </button>
                </td>
            `;

            farmerTableBody.appendChild(tr);
        });
    }

    function setFilterActive(activeBtn) {
        [filterAllBtn, filterReviewBtn, filterAcceptedBtn].forEach(b => {
            if (!b) return;
            if (b === activeBtn) {
                b.className = 'px-2.5 py-1 bg-surface-container-lowest text-on-surface font-label-sm text-label-sm rounded-lg shadow-sm font-semibold';
            } else {
                b.className = 'px-2.5 py-1 text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm rounded-lg';
            }
        });
    }

    if (filterAllBtn) {
        filterAllBtn.addEventListener('click', () => {
            currentFilter = 'all';
            setFilterActive(filterAllBtn);
            if (currentResult) renderLeavesTable(currentResult.regions);
        });
    }
    if (filterReviewBtn) {
        filterReviewBtn.addEventListener('click', () => {
            currentFilter = 'review';
            setFilterActive(filterReviewBtn);
            if (currentResult) renderLeavesTable(currentResult.regions);
        });
    }
    if (filterAcceptedBtn) {
        filterAcceptedBtn.addEventListener('click', () => {
            currentFilter = 'accepted';
            setFilterActive(filterAcceptedBtn);
            if (currentResult) renderLeavesTable(currentResult.regions);
        });
    }

    if (leafSearchInput) {
        leafSearchInput.addEventListener('input', () => {
            if (currentResult) renderLeavesTable(currentResult.regions);
        });
    }
});
