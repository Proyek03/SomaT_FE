/**
 * SomaT - Prediction Controller (Material Design 3)
 * Integrates YOLOv8 multi-leaf detection, IACE contrast enhancement, and Grad-CAM XAI.
 */

document.addEventListener('DOMContentLoaded', () => {
    Auth.requireAuth();

    // User greeting & Logout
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

    // Native M3 Guidance Dialog (with focus restoration)
    const guidanceBtn = document.getElementById('guidance-btn');
    const guidanceModal = document.getElementById('guidance-modal');
    const closeGuidanceBtn = document.getElementById('close-guidance-btn');
    const okGuidanceBtn = document.getElementById('ok-guidance-btn');
    const extraGuideTriggers = Array.from(document.querySelectorAll('[data-open-guidance]'));
    if (window.SomatDialog && guidanceModal) {
        window.SomatDialog.bind(
            guidanceModal,
            [guidanceBtn, ...extraGuideTriggers],
            [closeGuidanceBtn, okGuidanceBtn]
        );
    }

    // Upload Panel Toggle (#upload-toggle-btn & #rail-new-scan-btn)
    const uploadToggleBtn = document.getElementById('upload-toggle-btn');
    const railNewScanBtn = document.getElementById('rail-new-scan-btn');
    const uploadPanel = document.getElementById('upload-panel');
    const closeUploadBtn = document.getElementById('close-upload-btn');

    const openUploadPanel = () => {
        if (!uploadPanel) return;
        uploadPanel.classList.remove('hidden');
        if (closeUploadBtn && currentResult) closeUploadBtn.classList.remove('hidden');
        uploadPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (uploadToggleBtn) uploadToggleBtn.addEventListener('click', openUploadPanel);
    if (railNewScanBtn) railNewScanBtn.addEventListener('click', openUploadPanel);
    if (closeUploadBtn && uploadPanel) {
        closeUploadBtn.addEventListener('click', () => uploadPanel.classList.add('hidden'));
    }

    // In-page M3 Image Lightbox Dialog (replaces window.open redirect)
    const zoomOverviewBtn = document.getElementById('zoom-overview-btn');
    const overviewImage = document.getElementById('overviewImage');
    const previewModal = document.getElementById('image-preview-modal');
    const previewModalImg = document.getElementById('imagePreviewImg');
    const previewModalTitle = document.getElementById('imagePreviewTitle');
    const closePreviewBtn = document.getElementById('close-preview-btn');
    let lastPreviewTrigger = null;

    const openImagePreview = (src, title, trigger) => {
        if (!src || !previewModal || !previewModalImg) return;
        lastPreviewTrigger = trigger || document.activeElement;
        previewModalImg.src = src;
        previewModalImg.alt = title || 'Pratinjau gambar daun tomat';
        if (previewModalTitle) previewModalTitle.textContent = title || 'Pratinjau Gambar Daun';
        if (!previewModal.open && typeof previewModal.showModal === 'function') {
            previewModal.showModal();
        }
    };

    if (previewModal) {
        if (closePreviewBtn) closePreviewBtn.addEventListener('click', () => previewModal.close());
        previewModal.addEventListener('click', (e) => {
            if (e.target === previewModal) previewModal.close();
        });
        previewModal.addEventListener('close', () => {
            if (lastPreviewTrigger && typeof lastPreviewTrigger.focus === 'function') {
                lastPreviewTrigger.focus();
            }
        });
    }

    if (zoomOverviewBtn && overviewImage) {
        zoomOverviewBtn.addEventListener('click', () => {
            openImagePreview(overviewImage.src, 'Peta Deteksi Daun (Ukuran Penuh)', zoomOverviewBtn);
        });
    }

    [
        ['tab2-crop-img', 'Potongan Asli Helai Daun'],
        ['tab2-iace-img', 'Hasil Perbaikan Kontras IACE'],
        ['tab3-input-img', 'Input Model (IACE)'],
        ['tab3-gradcam-img', 'Peta Atensi Grad-CAM']
    ].forEach(([id, label]) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('click', () => openImagePreview(el.src, label, el));
        }
    });

    // Upload elements
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const uploadPreviewContainer = document.getElementById('uploadPreviewContainer');
    const sourceImagePreview = document.getElementById('sourceImagePreview');
    const previewFileName = document.getElementById('previewFileName');
    const predictBtn = document.getElementById('predictBtn');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const alertBox = document.getElementById('alertBox');

    // Loading Card Elements
    const loadingTitle = document.getElementById('loadingTitle');
    const loadingStepText = document.getElementById('loadingStepText');
    const loadingProgressBar = document.getElementById('loadingProgressBar');
    const loadingElapsedText = document.getElementById('loadingElapsedText');
    const loadingPercentText = document.getElementById('loadingPercentText');

    // Results Area
    const resultsArea = document.getElementById('results-area');

    // Bento Elements
    const statusBadgeText = document.getElementById('status-badge-text');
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

    // Map Elements
    const toggleBboxes = document.getElementById('toggle-bboxes');
    const bboxContainer = document.getElementById('bbox-container');
    const legendAccepted = document.getElementById('legend-accepted');
    const legendReview = document.getElementById('legend-review');
    const legendLow = document.getElementById('legend-low');

    // Tabs & Leaf Table
    const farmerTableBody = document.getElementById('farmerTableBody');
    const leafTableFooter = document.getElementById('leafTableFooter');
    const leafTableCountText = document.getElementById('leafTableCountText');
    const toggleAllLeavesBtn = document.getElementById('toggleAllLeavesBtn');
    const leafSearchInput = document.getElementById('leafSearchInput');
    const filterAllBtn = document.getElementById('filter-all');
    const filterReviewBtn = document.getElementById('filter-review');
    const filterAcceptedBtn = document.getElementById('filter-accepted');

    // Tab 2 Elements
    const tab2Heading = document.getElementById('tab2-heading');
    const tab2Subheading = document.getElementById('tab2-subheading');
    const tab2ContrastBadge = document.getElementById('tab2-contrast-badge');
    const tab2CropImg = document.getElementById('tab2-crop-img');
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
    let currentFile = null;
    let currentResult = null;
    let selectedRegionIdx = 0;
    let currentFilter = 'all';
    let showAllLeaves = false;
    const LEAF_PAGE_LIMIT = 10;
    let loadingInterval = null;
    let loadingSeconds = 0;
    let originalImageWidth = 0;
    let originalImageHeight = 0;

    // =================================================================
    // HELPERS
    // =================================================================

    function getRawConfidence(r) {
        const val = r?.resnet_confidence ?? r?.resnet_prob ?? r?.resnet_conf ?? null;
        return typeof val === 'number' && !Number.isNaN(val) ? val : null;
    }

    function formatConfidencePct(val) {
        if (val === null) return '—';
        return `${Math.round(val <= 1 ? val * 100 : val)}%`;
    }

    function getRawYoloConf(r) {
        const val = r?.yolo_confidence ?? r?.yolo_conf ?? null;
        return typeof val === 'number' && !Number.isNaN(val) ? val : null;
    }

    function friendlyDiseaseName(name) {
        if (!name || name === 'UNKNOWN' || name === 'Unknown') return 'Tidak Dikenali Model';
        const s = String(name).toLowerCase();
        if (s.includes('unknown') || s.includes('tidak dikenali')) return 'Tidak Dikenali Model';
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) return 'Early Blight';
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) return 'Late Blight';
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) return 'Leaf Mold';
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) return 'Bacterial Spot';
        if (s.includes('healthy') || s.includes('sehat')) return 'Healthy';
        return name;
    }

    function scientificDiseaseName(name) {
        if (!name || name === 'UNKNOWN' || name === 'Unknown') return '(Foto Buram / Di Luar Distribusi)';
        const s = String(name).toLowerCase();
        if (s.includes('unknown') || s.includes('tidak dikenali')) return '(Foto Buram / Di Luar Distribusi)';
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) return '(Bercak Kering / Alternaria solani)';
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) return '(Busuk Daun / Hawar Daun / Phytophthora infestans)';
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) return '(Kapang Daun / Jamur Beludru / Passalora fulva)';
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) return '(Bercak Bakteri / Kudis Bakteri / Xanthomonas spp.)';
        if (s.includes('healthy') || s.includes('sehat')) return '(Sehat / Bebas Gejala Penyakit)';
        return '';
    }

    function shortIndonesianName(name) {
        if (!name || name === 'UNKNOWN' || name === 'Unknown') return 'Tidak Dikenali Model';
        const s = String(name).toLowerCase();
        if (s.includes('unknown') || s.includes('tidak dikenali')) return 'Tidak Dikenali Model';
        if (s.includes('early') || s.includes('alternaria') || s.includes('bercak kering')) return 'Bercak Kering';
        if (s.includes('late') || s.includes('phytophthora') || s.includes('busuk daun') || s.includes('hawar')) return 'Busuk Daun / Hawar Daun';
        if (s.includes('mold') || s.includes('passalora') || s.includes('kapang daun') || s.includes('beludru')) return 'Kapang Daun';
        if (s.includes('bacterial') || s.includes('xanthomonas') || s.includes('bercak bakteri') || s.includes('kudis')) return 'Bercak Bakteri';
        if (s.includes('healthy') || s.includes('sehat')) return 'Sehat';
        return name;
    }

    function isRegionAccepted(r) {
        return r && (r.status === 'SUPPORTED_AGREEMENT' || r.pipeline_status === 'SUPPORTED_AGREEMENT');
    }

    // =================================================================
    // TAB NAVIGATION (M3 Segmented Control)
    // =================================================================

    function switchTab(index) {
        [1, 2, 3].forEach((i) => {
            const btn = document.getElementById(`tab-btn-${i}`);
            const pane = document.getElementById(`tab-content-${i}`);
            if (!btn || !pane) return;
            const active = i === index;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
            pane.classList.toggle('hidden', !active);
        });
    }
    window.switchTab = switchTab;

    // =================================================================
    // FILE DRAG & DROP (Guards label click to prevent double file picker)
    // =================================================================

    if (dropZone && fileInput) {
        dropZone.addEventListener('click', (e) => {
            if (e.target.closest('label') || e.target === fileInput) return;
            fileInput.click();
        });

        ['dragenter', 'dragover'].forEach((eventName) => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropZone.classList.add('is-dragover');
            });
        });

        ['dragleave', 'drop'].forEach((eventName) => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropZone.classList.remove('is-dragover');
            });
        });

        dropZone.addEventListener('drop', (e) => {
            const files = e.dataTransfer?.files;
            if (files && files.length > 0) handleFileSelect(files[0]);
        });

        fileInput.addEventListener('change', () => {
            if (fileInput.files && fileInput.files.length > 0) {
                handleFileSelect(fileInput.files[0]);
            }
        });
    }

    function handleFileSelect(file) {
        if (!file.type.startsWith('image/')) {
            showNotification('Harap pilih berkas foto citra daun yang valid (JPG, PNG, WEBP).', 'error');
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            showNotification('Ukuran berkas melebihi batas 15 MB.', 'error');
            return;
        }

        hideNotification();
        currentFile = file;
        previewFileName.textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;

        const reader = new FileReader();
        reader.onload = (e) => {
            sourceImagePreview.src = e.target.result;
            uploadPreviewContainer.classList.remove('hidden');

            const testImg = new Image();
            testImg.onload = () => {
                originalImageWidth = testImg.naturalWidth;
                originalImageHeight = testImg.naturalHeight;
            };
            testImg.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // =================================================================
    // NOTIFICATION BANNER
    // =================================================================

    function showNotification(msg, type = 'error') {
        if (!alertBox) return;
        alertBox.className = `m3-banner ${type === 'error' ? 'm3-banner--error' : 'm3-banner--success'}`;
        alertBox.replaceChildren();
        if (window.SomatIcons) {
            alertBox.appendChild(window.SomatIcons.create(type === 'error' ? 'alert' : 'check', 'm3-icon--sm'));
        }
        const span = document.createElement('span');
        span.textContent = msg;
        alertBox.appendChild(span);
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function hideNotification() {
        if (alertBox) alertBox.className = 'm3-banner hidden';
    }

    // =================================================================
    // ANIMATED MULTI-STAGE LOADING
    // =================================================================

    const loadingStages = [
        { pct: 15, sec: 0.0, title: 'Mengunggah Foto Tanaman', text: 'Mengunggah citra daun ke server dan memeriksa format…' },
        { pct: 35, sec: 1.2, title: 'Deteksi Lesi YOLOv8', text: 'Mendeteksi helai daun dan mengekstraksi koordinat kotak deteksi…' },
        { pct: 60, sec: 2.8, title: 'Peningkatan Adaptif IACE', text: 'Menyesuaikan pencahayaan dan kontras lesi mikro…' },
        { pct: 85, sec: 4.2, title: 'Klasifikasi ResNet9 & Deep k-NN', text: 'Mengklasifikasikan patogen dan menguji reliabilitas…' },
        { pct: 96, sec: 5.6, title: 'Menyusun Hasil Diagnosis Awal', text: 'Merangkum rekomendasi proteksi tanaman…' }
    ];

    function startLoadingAnimation() {
        if (!loadingSpinner) return;
        loadingSpinner.classList.remove('hidden');
        loadingSeconds = 0;
        let stageIdx = 0;
        updateStage(loadingStages[0]);

        loadingInterval = setInterval(() => {
            loadingSeconds += 0.2;
            if (loadingElapsedText) loadingElapsedText.textContent = `${loadingSeconds.toFixed(1)}s`;
            if (stageIdx < loadingStages.length - 1 && loadingSeconds >= loadingStages[stageIdx + 1].sec) {
                stageIdx++;
                updateStage(loadingStages[stageIdx]);
            }
        }, 200);
    }

    function updateStage(st) {
        if (loadingTitle) loadingTitle.textContent = st.title;
        if (loadingStepText) loadingStepText.textContent = st.text;
        if (loadingProgressBar) loadingProgressBar.style.width = `${st.pct}%`;
        if (loadingPercentText) loadingPercentText.textContent = `${st.pct}%`;
    }

    function stopLoadingAnimation(isSuccess) {
        if (loadingInterval) {
            clearInterval(loadingInterval);
            loadingInterval = null;
        }
        if (isSuccess) {
            if (loadingProgressBar) loadingProgressBar.style.width = '100%';
            if (loadingPercentText) loadingPercentText.textContent = '100%';
            if (loadingStepText) loadingStepText.textContent = 'Pemeriksaan selesai.';
        }
    }

    // =================================================================
    // PREDICTION SUBMISSION
    // =================================================================

    if (predictBtn) {
        predictBtn.addEventListener('click', async () => {
            if (!currentFile) {
                showNotification('Silakan pilih berkas foto daun tomat terlebih dahulu.');
                return;
            }

            hideNotification();
            predictBtn.disabled = true;
            startLoadingAnimation();

            const formData = new FormData();
            formData.append('image', currentFile);

            try {
                const token = Auth.getToken();
                if (!token) throw new Error('Sesi Anda belum login atau telah berakhir. Silakan login kembali.');

                const res = await fetch(`${CONFIG.API_BASE_URL}/predict`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                });

                const text = await res.text();
                let data = {};
                try {
                    data = JSON.parse(text);
                } catch (_) {
                    throw new Error(`Respon backend bukan format JSON valid (HTTP ${res.status}).`);
                }

                if (!res.ok) throw new Error(data.message || 'Gagal memproses diagnosis dari server.');

                stopLoadingAnimation(true);

                setTimeout(() => {
                    if (loadingSpinner) loadingSpinner.classList.add('hidden');
                    const resData = data.data;
                    try {
                        sessionStorage.setItem('somat_active_result', JSON.stringify(resData));
                    } catch (_) {}

                    currentResult = parseResult(resData);
                    renderCompleteDashboard(currentResult);

                    if (uploadPanel) uploadPanel.classList.add('hidden');
                }, 350);
            } catch (err) {
                stopLoadingAnimation(false);
                if (loadingSpinner) loadingSpinner.classList.add('hidden');
                showNotification(err.message || 'Terjadi kesalahan saat memeriksa tanaman.');
            } finally {
                predictBtn.disabled = false;
            }
        });
    }

    function parseResult(resData) {
        let result = resData;
        if (resData && typeof resData.detail === 'object' && resData.detail !== null) {
            result = resData.detail;
        }
        if (!result.regions && resData.regions) result.regions = resData.regions;
        if (!result.branch && resData.branch) result.branch = resData.branch;
        if (!result.history_id && (resData.history_id || resData.id)) {
            result.history_id = resData.history_id || resData.id;
        }
        if (!result.overview_image && resData.overview_image) {
            result.overview_image = resData.overview_image;
        }
        if (!result.image_url && (resData.image_url || resData.image_path)) {
            result.image_url = resData.image_url || resData.image_path;
        }
        return result;
    }

    // =================================================================
    // DASHBOARD RENDERING
    // =================================================================

    function setActionSteps(items, accentClass = 'text-primary') {
        if (!actionSteps) return;
        actionSteps.replaceChildren();
        items.forEach((stepText, idx) => {
            const li = document.createElement('li');
            const num = document.createElement('span');
            num.className = `t-label-md ${accentClass}`;
            num.textContent = `${idx + 1}.`;
            const body = document.createElement('span');
            body.textContent = stepText;
            li.append(num, body);
            actionSteps.appendChild(li);
        });
    }

    function renderCompleteDashboard(result) {
        if (!result) return;
        if (uploadPanel) uploadPanel.classList.add('hidden');
        if (resultsArea) resultsArea.classList.remove('hidden');
        showAllLeaves = false;

        const regions = result.regions || [];
        const numRegions = result.num_regions || result.num_regions_found || regions.length;
        const acceptedCount = result.accepted_count !== undefined
            ? result.accepted_count
            : regions.filter(isRegionAccepted).length;
        const reviewCount = result.review_count !== undefined
            ? result.review_count
            : (numRegions - acceptedCount);

        if (statusBadgeText) {
            statusBadgeText.textContent = numRegions > 0
                ? `Hasil Pemeriksaan Siap · ${numRegions} Bagian Dianalisis`
                : 'Hasil Pemeriksaan Siap · Analisis Kanopi';
        }

        const isNonPlant = result.overall_status === 'REJECTED_NON_PLANT';
        let dominantDiag = null;
        let indTitle = '';
        let indSci = '';

        if (isNonPlant) {
            indTitle = 'Tidak Dikenali Model';
            indSci = '(Bukan Daun Tanaman Tomat)';
        } else if (acceptedCount > 0 && result.final_diagnosis) {
            dominantDiag = result.final_diagnosis;
            indTitle = friendlyDiseaseName(dominantDiag);
            indSci = scientificDiseaseName(dominantDiag);
        } else if (numRegions === 0) {
            dominantDiag = 'Healthy';
            indTitle = 'Healthy';
            indSci = '(Diagnosis Awal: Sehat / Bebas Gejala Penyakit)';
        } else {
            dominantDiag = 'Review';
            indTitle = 'Perlu Pemeriksaan Lapangan';
            indSci = `(Terdeteksi Gejala Mencurigakan · 0/${numRegions} Daun Terverifikasi)`;
        }

        if (mainDiagnosisTitle) mainDiagnosisTitle.textContent = indTitle;
        if (mainDiagnosisScientific) mainDiagnosisScientific.textContent = indSci;

        if (mainDiagnosisSignificance) {
            if (isNonPlant) mainDiagnosisSignificance.textContent = 'Objek Non-Tanaman';
            else if (numRegions === 0) mainDiagnosisSignificance.textContent = 'Analisis Kanopi Penuh';
            else mainDiagnosisSignificance.textContent = `${acceptedCount} / ${numRegions} Daun`;
        }

        if (mainDiagnosisBadge) {
            if (isNonPlant) mainDiagnosisBadge.className = 'status-pill status-pill--low';
            else if (acceptedCount > 0 || numRegions === 0) mainDiagnosisBadge.className = 'status-pill status-pill--verified';
            else mainDiagnosisBadge.className = 'status-pill status-pill--review';
        }

        if (mainDiagnosisBadgeText) {
            if (isNonPlant) mainDiagnosisBadgeText.textContent = 'Bukan Daun Tomat';
            else if (acceptedCount > 0 || numRegions === 0) mainDiagnosisBadgeText.textContent = 'Diagnosis Awal Terverifikasi';
            else mainDiagnosisBadgeText.textContent = 'Diagnosis Awal: Perlu Dicek';
        }

        if (whatMeansText) {
            if (isNonPlant) {
                whatMeansText.textContent = 'Foto tidak teridentifikasi sebagai daun tanaman tomat.';
            } else if (dominantDiag === 'Healthy') {
                whatMeansText.textContent = 'Pola daun konsisten dengan jaringan daun tomat sehat tanpa bercak lesi penyakit.';
            } else if (dominantDiag === 'Review') {
                whatMeansText.textContent = 'Terdeteksi anomali pada helai daun, namun keyakinan model belum mencapai ambang verifikasi otomatis.';
            } else if (dominantDiag) {
                whatMeansText.textContent = `Terdeteksi pola bercak khas ${indTitle}. Periksa permukaan atas dan bawah helai daun sekitar.`;
            } else {
                whatMeansText.textContent = 'Bukti visual belum cukup kuat untuk memastikan jenis penyakit pada foto ini.';
            }
        }

        if (whatMeansNoteText) {
            if (isNonPlant) whatMeansNoteText.textContent = 'Foto tidak memenuhi syarat daun tomat';
            else if (numRegions === 0 || acceptedCount > 0) whatMeansNoteText.textContent = 'Diagnosis awal terindikasi kuat';
            else whatMeansNoteText.textContent = 'Diperlukan konfirmasi langsung di kebun';
        }

        if (isNonPlant) {
            setActionSteps([
                'Pastikan memotret daun tanaman tomat asli di kebun.',
                'Ambil foto jarak dekat (20–30 cm) dengan pencahayaan merata.',
                'Hindari objek selain tanaman di dalam bingkai foto.'
            ]);
        } else if (dominantDiag === 'Healthy') {
            setActionSteps([
                'Pertahankan sanitasi dan drainase lahan yang baik.',
                'Lakukan pemantauan berkala setiap 3–5 hari.',
                'Pastikan sirkulasi udara antar bedengan tetap lancar.'
            ]);
        } else if (dominantDiag === 'Review') {
            setActionSteps([
                'Periksa helai bertanda kuning secara langsung di lapangan.',
                'Jika ada bercak cokelat/basah nyata, isolasi daun bergejala.',
                'Ambil foto ulang lebih dekat bila kondisi cahaya kurang merata.'
            ], 'text-review');
        } else {
            setActionSteps([
                'Periksa area daun bertanda kotak hijau dan kuning.',
                'Pangkas atau isolasi daun dengan lesi parah.',
                'Konsultasikan penanganan dengan petugas PPL setempat.'
            ]);
        }

        // Donut Chart & Distribution
        const total = Math.max(1, numRegions);
        if (statTotalLabel) statTotalLabel.textContent = `${numRegions} Total`;
        if (donutTotal) donutTotal.textContent = `${numRegions}`;
        if (statAcceptedText) statAcceptedText.textContent = `${acceptedCount} Meyakinkan`;
        if (statReviewText) statReviewText.textContent = `${reviewCount} Perlu Dicek`;

        const circumference = 88;
        const dashAccepted = ((acceptedCount / total) * circumference).toFixed(1);
        const dashReview = ((reviewCount / total) * circumference).toFixed(1);

        if (donutAccepted) donutAccepted.setAttribute('stroke-dasharray', `${dashAccepted} ${circumference}`);
        if (donutReview) {
            donutReview.setAttribute('stroke-dasharray', `${dashReview} ${circumference}`);
            donutReview.setAttribute('stroke-dashoffset', `-${dashAccepted}`);
        }

        if (legendAccepted) legendAccepted.innerHTML = `<span class="status-dot status-dot--verified"></span>Meyakinkan (${acceptedCount})`;
        if (legendReview) legendReview.innerHTML = `<span class="status-dot status-dot--review"></span>Perlu Dicek (${reviewCount})`;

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

        renderLeavesTable(regions);
        selectedRegionIdx = 0;
        if (regions.length > 0) selectLeaf(0);
    }

    // =================================================================
    // BOUNDING BOXES OVERLAY
    // =================================================================

    function renderBoundingBoxes(regions) {
        if (!bboxContainer) return;
        bboxContainer.replaceChildren();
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
            const boxColor = isAccepted ? '#166534' : '#b45309';
            const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
            const shortName = friendlyDiseaseName(r.final_diagnosis || r.resnet_class || r.resnet_label || 'Daun');
            const confRaw = getRawConfidence(r);
            const confSuffix = confRaw !== null ? ` ${formatConfidencePct(confRaw)}` : '';
            const tagLabel = isAccepted
                ? `#${regNum} ${shortName}${confSuffix}`
                : `#${regNum} Perlu Cek · ${shortName}${confSuffix}`;

            const isTopEdge = parseFloat(topPct) < 5;

            const boxEl = document.createElement('div');
            boxEl.id = `box-region-${idx}`;
            boxEl.className = 'leaf-box';
            boxEl.dataset.regionIndex = String(idx);
            boxEl.dataset.accepted = isAccepted ? 'true' : 'false';
            boxEl.style.left = `${leftPct}%`;
            boxEl.style.top = `${topPct}%`;
            boxEl.style.width = `${widthPct}%`;
            boxEl.style.height = `${heightPct}%`;
            boxEl.style.border = `2px solid ${boxColor}`;
            boxEl.style.backgroundColor = isAccepted ? 'rgba(22, 101, 52, 0.08)' : 'rgba(180, 83, 9, 0.08)';
            boxEl.style.zIndex = '10';

            boxEl.onclick = (e) => {
                e.stopPropagation();
                selectLeaf(idx);
                switchTab(2);
            };

            const tag = document.createElement('div');
            tag.className = 'yolo-tag';
            tag.style.backgroundColor = boxColor;
            tag.style.left = isTopEdge ? '0' : '-2px';
            if (isTopEdge) {
                tag.style.top = '0';
                tag.style.borderRadius = '0 0 6px 0';
            } else {
                tag.style.bottom = '100%';
                tag.style.borderRadius = '6px 6px 0 0';
            }
            tag.textContent = tagLabel;

            boxEl.appendChild(tag);
            bboxContainer.appendChild(boxEl);
        });

        updateBoxHighlight(selectedRegionIdx);
    }

    function updateBoxHighlight(activeIdx) {
        document.querySelectorAll('.leaf-box').forEach((box) => {
            const idx = parseInt(box.dataset.regionIndex, 10);
            const isSelected = idx === activeIdx;
            const isAccepted = box.dataset.accepted === 'true';
            const baseColor = isAccepted ? '#166534' : '#b45309';

            if (isSelected) {
                box.style.border = `2.5px solid ${baseColor}`;
                box.style.boxShadow = `0 0 0 2px #ffffff, 0 0 10px ${baseColor}`;
                box.style.zIndex = '30';
                box.style.backgroundColor = isAccepted ? 'rgba(22, 101, 52, 0.20)' : 'rgba(180, 83, 9, 0.20)';
            } else {
                box.style.border = `2px solid ${baseColor}`;
                box.style.boxShadow = 'none';
                box.style.zIndex = '10';
                box.style.backgroundColor = isAccepted ? 'rgba(22, 101, 52, 0.08)' : 'rgba(180, 83, 9, 0.08)';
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
    // LEAF SELECTION & INSPECTION DETAILS
    // =================================================================

    function selectLeaf(idx) {
        if (!currentResult || !currentResult.regions || !currentResult.regions[idx]) return;
        selectedRegionIdx = idx;
        const r = currentResult.regions[idx];
        const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
        const isAccepted = isRegionAccepted(r);
        const diagName = friendlyDiseaseName(r.final_diagnosis || r.resnet_class || r.resnet_label || 'Tanaman');

        updateBoxHighlight(idx);

        // Highlight matching table row using true regionIndex (works even when filtered!)
        document.querySelectorAll('#farmerTableBody tr[data-region-index]').forEach((tr) => {
            const rIdx = Number(tr.dataset.regionIndex);
            tr.setAttribute('aria-selected', String(rIdx === idx));
        });

        // Update Tab 2 (IACE Module)
        if (tab2Heading) tab2Heading.textContent = `Modul Perbaikan Citra IACE — Daun #${regNum}`;
        if (tab2Subheading) tab2Subheading.textContent = `Image Adaptation & Contrast Enhancement · ${diagName} (${shortIndonesianName(diagName)})`;
        if (tab2ContrastBadge) {
            tab2ContrastBadge.className = `status-pill ${isAccepted ? 'status-pill--verified' : 'status-pill--review'}`;
            tab2ContrastBadge.textContent = 'Kontras Ditingkatkan';
        }

        const cropSrc = r.crop_image || r.image_url || (overviewImage ? overviewImage.src : '');
        const iaceSrc = r.iace_image || cropSrc;

        if (tab2CropImg) tab2CropImg.src = cropSrc;
        if (tab2IaceImg) tab2IaceImg.src = iaceSrc;
        if (tab2GammaValue) tab2GammaValue.textContent = typeof r.gamma === 'number' ? r.gamma.toFixed(2) : '—';
        if (tab2EntropyValue) tab2EntropyValue.textContent = typeof r.entropy === 'number' ? `${r.entropy.toFixed(2)} bits` : '—';

        // Update Tab 3 (Grad-CAM XAI)
        if (tab3Heading) tab3Heading.textContent = `Inspeksi Grad-CAM — Daun #${regNum}`;
        if (tab3Dot) tab3Dot.className = `status-dot ${isAccepted ? 'status-dot--verified' : 'status-dot--review'}`;
        if (tab3StatusBadge) {
            tab3StatusBadge.className = `status-pill ${isAccepted ? 'status-pill--verified' : 'status-pill--review'}`;
            tab3StatusBadge.textContent = isAccepted ? 'Meyakinkan' : 'Perlu Dicek';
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

        const confRaw = getRawConfidence(r);
        const confStr = formatConfidencePct(confRaw);
        const yoloRaw = getRawYoloConf(r);
        const yoloStr = yoloRaw !== null ? `${(yoloRaw <= 1 ? yoloRaw * 100 : yoloRaw).toFixed(1)}%` : '—';

        if (tab3AnalysisText) {
            tab3AnalysisText.textContent = confRaw !== null
                ? `Skor keyakinan ResNet9 untuk ${diagName} (${shortIndonesianName(diagName)}) adalah ${confStr}. Peta Grad-CAM menyoroti area lesi yang dipertajam melalui IACE.`
                : `Skor keyakinan ResNet9 tidak tersedia untuk ${diagName}. Periksa langsung area daun di lapangan.`;
        }

        if (tab3TechDetails) {
            tab3TechDetails.replaceChildren();
            [
                ['Region ID', `#${regNum}`],
                ['Status Pipeline', r.status || r.pipeline_status || '—'],
                ['Deteksi YOLO', yoloStr],
                ['Keyakinan ResNet9', confStr]
            ].forEach(([label, val]) => {
                const row = document.createElement('div');
                row.className = 'tech-details-row';
                const k = document.createElement('span');
                k.className = 'text-muted';
                k.textContent = label;
                const v = document.createElement('strong');
                v.className = 'tabular';
                v.textContent = val;
                row.append(k, v);
                tab3TechDetails.appendChild(row);
            });
        }
    }
    window.selectLeaf = selectLeaf;

    // On-demand Grad-CAM fetch button
    if (tab3BtnFetch) {
        tab3BtnFetch.addEventListener('click', async () => {
            if (!currentResult || !currentResult.regions || !currentResult.regions[selectedRegionIdx]) return;
            const requestedIdx = selectedRegionIdx;
            const r = currentResult.regions[requestedIdx];
            const historyId = currentResult.history_id;
            const token = Auth.getToken();

            if (!historyId || !token) {
                showNotification('ID riwayat tidak ditemukan untuk memanggil Grad-CAM.');
                return;
            }

            if (tab3Spin) tab3Spin.classList.remove('hidden');
            tab3BtnFetch.disabled = true;

            try {
                const regionNumber = (r.region_id !== undefined ? r.region_id : requestedIdx) + 1;
                const res = await fetch(`${CONFIG.API_BASE_URL}/predict/explain/${historyId}?region=${regionNumber}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const text = await res.text();
                let data = {};
                try { data = JSON.parse(text); } catch (_) { throw new Error('Respon Grad-CAM bukan JSON valid.'); }
                if (!res.ok) throw new Error(data.message || 'Gagal menghasilkan Grad-CAM.');

                const exp = data.data || {};
                r.gradcam_overlay = exp.gradcam_overlay;
                if (selectedRegionIdx === requestedIdx && tab3GradcamImg && r.gradcam_overlay) {
                    tab3GradcamImg.src = r.gradcam_overlay;
                    tab3GradcamImg.classList.remove('hidden');
                    if (tab3GradcamPlaceholder) tab3GradcamPlaceholder.classList.add('hidden');
                }
            } catch (err) {
                showNotification(err.message || 'Gagal menghasilkan visualisasi Grad-CAM.');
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
        farmerTableBody.replaceChildren();

        if (!regions || regions.length === 0) {
            if (leafTableFooter) leafTableFooter.classList.add('hidden');
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 4;
            td.className = 'text-muted';
            td.style.textAlign = 'center';
            td.textContent = 'Tidak ada data daun terdeteksi.';
            tr.appendChild(td);
            farmerTableBody.appendChild(tr);
            return;
        }

        const acceptedCount = regions.filter(isRegionAccepted).length;
        const reviewCount = regions.length - acceptedCount;

        if (filterAllBtn) filterAllBtn.textContent = `Semua (${regions.length})`;
        if (filterReviewBtn) filterReviewBtn.textContent = `Dicek (${reviewCount})`;
        if (filterAcceptedBtn) filterAcceptedBtn.textContent = `Meyakinkan (${acceptedCount})`;

        const query = (leafSearchInput ? leafSearchInput.value : '').toLowerCase().trim();

        const filteredEntries = [];
        regions.forEach((r, idx) => {
            const regNum = r.region_id !== undefined ? r.region_id + 1 : idx + 1;
            const isAccepted = isRegionAccepted(r);
            const diag = friendlyDiseaseName(r.final_diagnosis || r.resnet_class || r.resnet_label || 'Daun Tomat');
            const indSub = shortIndonesianName(r.final_diagnosis || r.resnet_class || r.resnet_label || '');

            if (currentFilter === 'accepted' && !isAccepted) return;
            if (currentFilter === 'review' && isAccepted) return;

            if (query) {
                const matchNum = `#${regNum}`.includes(query) || `${regNum}`.includes(query);
                const matchDiag = diag.toLowerCase().includes(query) || indSub.toLowerCase().includes(query);
                if (!matchNum && !matchDiag) return;
            }
            filteredEntries.push({ r, idx, regNum, isAccepted, diag, indSub });
        });

        const totalFiltered = filteredEntries.length;
        const visibleEntries = showAllLeaves ? filteredEntries : filteredEntries.slice(0, LEAF_PAGE_LIMIT);

        visibleEntries.forEach(({ r, idx, regNum, isAccepted, diag, indSub }) => {
            const confRaw = getRawConfidence(r);
            const confText = confRaw !== null ? `${formatConfidencePct(confRaw)} keyakinan` : 'Skor —';

            const tr = document.createElement('tr');
            tr.dataset.regionIndex = String(idx);
            tr.setAttribute('aria-selected', String(idx === selectedRegionIdx));
            tr.style.cursor = 'pointer';
            tr.addEventListener('click', () => {
                selectLeaf(idx);
                switchTab(2);
            });

            const tdNum = document.createElement('td');
            tdNum.className = `t-label-lg tabular ${isAccepted ? 'text-primary' : 'text-review'}`;
            tdNum.textContent = `#${regNum}`;

            const tdDiag = document.createElement('td');
            const diagTitle = document.createElement('div');
            diagTitle.className = 't-title-sm';
            diagTitle.textContent = diag;
            const diagSub = document.createElement('div');
            diagSub.className = 't-body-sm text-muted tabular';
            diagSub.textContent = `${indSub} · ${confText}`;
            tdDiag.append(diagTitle, diagSub);

            const tdStatus = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = `status-pill ${isAccepted ? 'status-pill--verified' : 'status-pill--review'}`;
            badge.textContent = isAccepted ? 'Meyakinkan' : 'Perlu Dicek';
            tdStatus.appendChild(badge);

            const tdAct = document.createElement('td');
            tdAct.style.textAlign = 'right';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'm3-btn m3-btn--tonal m3-btn--sm';
            btn.textContent = 'Inspeksi';
            tdAct.appendChild(btn);

            tr.append(tdNum, tdDiag, tdStatus, tdAct);
            farmerTableBody.appendChild(tr);
        });

        if (leafTableFooter && toggleAllLeavesBtn && leafTableCountText) {
            if (totalFiltered > LEAF_PAGE_LIMIT) {
                leafTableFooter.classList.remove('hidden');
                leafTableCountText.textContent = `Menampilkan ${visibleEntries.length} dari ${totalFiltered} daun`;
                toggleAllLeavesBtn.textContent = showAllLeaves ? 'Tampilkan 10 Baris' : `Lihat Semua (${totalFiltered})`;
            } else {
                leafTableFooter.classList.add('hidden');
            }
        }
    }

    if (toggleAllLeavesBtn) {
        toggleAllLeavesBtn.addEventListener('click', () => {
            showAllLeaves = !showAllLeaves;
            if (currentResult) renderLeavesTable(currentResult.regions);
        });
    }

    function setFilterActive(activeBtn) {
        [filterAllBtn, filterReviewBtn, filterAcceptedBtn].forEach((b) => {
            if (!b) return;
            const active = b === activeBtn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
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

    // =================================================================
    // INITIALIZATION & SESSION RESTORE
    // =================================================================

    try {
        const savedResult = sessionStorage.getItem('somat_active_result');
        if (savedResult) {
            const parsed = JSON.parse(savedResult);
            currentResult = parseResult(parsed);
            renderCompleteDashboard(currentResult);
        } else if (uploadPanel) {
            uploadPanel.classList.remove('hidden');
        }
    } catch (_) {
        if (uploadPanel) uploadPanel.classList.remove('hidden');
    }
});
