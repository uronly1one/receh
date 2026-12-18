(() => {
  const APP_VERSION = 'ver1.1';
  const STORAGE_KEY = 'receh_pwa_data_v1';

  const DEFAULT_CATEGORIES = {
    expense: [
      { id: 'dapur', name: 'Dapur & Makan', icon: '🍲' },
      { id: 'tagihan', name: 'Listrik & Tagihan', icon: '⚡' },
      { id: 'transport', name: 'Bensin & Jalan', icon: '⛽' },
      { id: 'jajan', name: 'Kopi & Jajan', icon: '🧋' },
      { id: 'rumah', name: 'Kebutuhan Rumah', icon: '🏡' },
      { id: 'anak', name: 'Keluarga & Anak', icon: '🧸' },
      { id: 'kesehatan', name: 'Kesehatan', icon: '💊' },
      { id: 'lainnya', name: 'Lainnya', icon: '✨' }
    ],
    income: [
      { id: 'gaji', name: 'Gaji Bulanan', icon: '💼' },
      { id: 'bonus', name: 'Bonus / THR', icon: '🎁' },
      { id: 'usaha', name: 'Hasil Usaha', icon: '📈' },
      { id: 'lain_masuk', name: 'Pemasukan Lain', icon: '🪙' }
    ]
  };

  const CARD_THEMES = ['card-theme-gold', 'card-theme-violet', 'card-theme-bronze', 'card-theme-pearl'];

  const defaultState = {
    monthlyBudget: 5000000,
    activeWalletIndex: 0,
    wallets: [
      { id: 'w_bersama', name: 'Tabungan Bersama', owner: 'Bersama', balance: 3500000, theme: 'card-theme-gold' },
      { id: 'w_suami', name: 'Dompet Suami', owner: 'Suami', balance: 1500000, theme: 'card-theme-violet' },
      { id: 'w_istri', name: 'Dompet Istri', owner: 'Istri', balance: 1750000, theme: 'card-theme-bronze' },
      { id: 'w_tunai', name: 'Uang Tunai Rumah', owner: 'Bersama', balance: 450000, theme: 'card-theme-pearl' }
    ],
    transactions: []
  };

  let state = loadState();
  let formState = { type: 'expense', actor: 'Suami', category: 'dapur' };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        monthlyBudget: Number(parsed.monthlyBudget) || 5000000,
        activeWalletIndex: Number(parsed.activeWalletIndex) || 0,
        wallets: Array.isArray(parsed.wallets) && parsed.wallets.length ? parsed.wallets : structuredClone(defaultState.wallets),
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : []
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function formatRupiah(num) {
    const n = Math.round(Number(num) || 0);
    const sign = n < 0 ? '-' : '';
    return sign + 'Rp ' + Math.abs(n).toLocaleString('id-ID');
  }

  function formatShort(num) {
    const n = Math.abs(Number(num) || 0);
    if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1) + ' Jt';
    if (n >= 1000) return Math.round(n / 1000) + ' Rb';
    return String(n);
  }

  function showToast(msg) {
    const el = document.getElementById('toastMsg');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getMonthKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  // Navigation & Fixed Sidebar
  const sideRail = document.getElementById('sideRail');
  document.getElementById('railToggle').addEventListener('click', () => {
    sideRail.classList.toggle('expanded');
  });

  function switchView(viewName) {
    document.querySelectorAll('.rail-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    const titles = {
      home: 'RECEH BERDUA',
      record: 'CATAT KILAT',
      wallets: 'TUMPUKAN DOMPET',
      analyze: 'ANALITIK BERDUA',
      report: 'LAPORAN & SYNC'
    };
    document.getElementById('pageTitle').textContent = titles[viewName] || 'RECEH';
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderAll();
  }

  document.querySelectorAll('.rail-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('quickAddFromHomeBtn').addEventListener('click', () => switchView('record'));
  document.getElementById('openWalletsTabBtn').addEventListener('click', () => switchView('wallets'));
  document.getElementById('seeAllHistoryBtn').addEventListener('click', () => switchView('report'));

  // Prevent accidental long-press context menu
  document.addEventListener('contextmenu', (e) => {
    if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
      e.preventDefault();
    }
  });

  // Render Hero & 7-Day Strip
  function renderHeroAndStrip() {
    const now = new Date();
    const monthNames = ['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'];
    document.getElementById('currentMonthLabel').textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()} • ${APP_VERSION}`;
    document.getElementById('headerGoalShort').textContent = formatShort(state.monthlyBudget);

    const totalBalance = state.wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
    document.getElementById('totalBalanceDisplay').textContent = formatRupiah(totalBalance);

    const currentMonth = getMonthKey(now);
    const todayKey = getTodayKey(now);
    let monthExpense = 0, monthIncome = 0, todayExpense = 0;

    state.transactions.forEach(tx => {
      if (tx.date.startsWith(currentMonth)) {
        if (tx.type === 'expense') monthExpense += tx.amount;
        if (tx.type === 'income') monthIncome += tx.amount;
      }
      if (tx.date === todayKey && tx.type === 'expense') todayExpense += tx.amount;
    });

    document.getElementById('todaySpentDisplay').textContent = formatRupiah(todayExpense);
    document.getElementById('monthIncomeDisplay').textContent = formatRupiah(monthIncome);
    document.getElementById('budgetSubDisplay').textContent = `Terpakai ${formatRupiah(monthExpense)} / ${formatRupiah(state.monthlyBudget)}`;

    const pct = state.monthlyBudget > 0 ? Math.min(100, Math.round((monthExpense / state.monthlyBudget) * 100)) : 0;
    document.getElementById('budgetArcCircle').style.strokeDasharray = `${(pct / 100) * 330} 440`;
    document.getElementById('budgetPctDisplay').textContent = `${pct}%`;

    const moodEl = document.getElementById('walletMoodEmoji');
    moodEl.textContent = pct <= 55 ? '😊' : (pct <= 85 ? '😐' : '😟');

    const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const weekContainer = document.getElementById('weekDaysContainer');
    weekContainer.innerHTML = '';
    let noSpendCount = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getTodayKey(d);
      const dayTxs = state.transactions.filter(t => t.date === key && t.type === 'expense');
      if (dayTxs.length === 0) noSpendCount++;
      const node = document.createElement('div');
      node.className = 'day-node';
      node.innerHTML = `
        <div class="day-ring ${dayTxs.length > 0 ? 'has-tx' : 'no-spend'} ${i === 0 ? 'today' : ''}">${dayTxs.length > 0 ? '•' : '✓'}</div>
        <span class="day-name">${dayLabels[d.getDay()]}</span>
      `;
      weekContainer.appendChild(node);
    }
    document.getElementById('noSpendStreakBadge').textContent = `${noSpendCount} Hari Hemat`;
  }

  // Smooth Wallet Stack
  function cycleWalletStack() {
    if (state.wallets.length <= 1) return;
    state.activeWalletIndex = (state.activeWalletIndex + 1) % state.wallets.length;
    saveState();
    renderWalletStacks();
  }

  function renderStackInto(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    const total = state.wallets.length;
    if (!total) {
      container.innerHTML = '<div class="empty-state">Belum ada dompet.</div>';
      return;
    }
    const activeIdx = state.activeWalletIndex % total;
    state.wallets.forEach((wallet, idx) => {
      const relPos = (idx - activeIdx + total) % total;
      const card = document.createElement('div');
      card.className = `stack-card ${wallet.theme || 'card-theme-gold'}`;
      card.dataset.pos = relPos <= 3 ? String(relPos) : 'hidden';
      card.innerHTML = `
        <div class="stack-card-top">
          <span class="stack-wallet-title">${wallet.name}</span>
          <span class="stack-owner-tag">${wallet.owner}</span>
        </div>
        <div class="stack-card-bottom">
          <div class="stack-balance">${formatRupiah(wallet.balance)}</div>
          <span class="stack-hint">${relPos === 0 && total > 1 ? `Ketuk geser (${activeIdx + 1}/${total})` : ''}</span>
        </div>
      `;
      card.addEventListener('click', cycleWalletStack);
      container.appendChild(card);
    });
  }

  function renderWalletStacks() {
    renderStackInto('homeWalletStack');
    renderStackInto('fullWalletStack');
    if (state.wallets.length) {
      const current = state.wallets[state.activeWalletIndex % state.wallets.length];
      document.getElementById('selectedWalletName').textContent = current.name;
      document.getElementById('selectedWalletOwner').textContent = current.owner;
      document.getElementById('selectedWalletBalance').textContent = formatRupiah(current.balance);
    }
  }

  // Record Form
  function renderRecordForm() {
    document.getElementById('txWalletSelect').innerHTML = state.wallets.map(w =>
      `<option value="${w.id}">${w.name} (${w.owner}) — ${formatShort(w.balance)}</option>`
    ).join('');

    const catGrid = document.getElementById('categoryGrid');
    const cats = DEFAULT_CATEGORIES[formState.type];
    if (!cats.some(c => c.id === formState.category)) formState.category = cats[0].id;

    catGrid.innerHTML = cats.map(c => `
      <button type="button" class="cat-chip ${c.id === formState.category ? 'active' : ''}" data-cat="${c.id}">
        <span>${c.icon}</span>
        <span>${c.name.split(' ')[0]}</span>
      </button>
    `).join('');

    catGrid.querySelectorAll('.cat-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        formState.category = btn.dataset.cat;
        renderRecordForm();
      });
    });
  }

  document.querySelectorAll('#txTypeControl .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#txTypeControl .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      formState.type = btn.dataset.type;
      renderRecordForm();
    });
  });

  document.querySelectorAll('#actorPills .actor-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#actorPills .actor-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      formState.actor = btn.dataset.actor;
    });
  });

  const amountInput = document.getElementById('txAmountInput');
  document.querySelectorAll('#amountWheel .wheel-item').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#amountWheel .wheel-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      amountInput.value = Number(btn.dataset.val).toLocaleString('id-ID');
    });
  });

  amountInput.addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '');
    e.target.value = digits ? Number(digits).toLocaleString('id-ID') : '';
    document.querySelectorAll('#amountWheel .wheel-item').forEach(b => b.classList.remove('active'));
  });

  document.getElementById('saveTxBtn').addEventListener('click', () => {
    const amount = Number(amountInput.value.replace(/\D/g, ''));
    if (!amount || amount <= 0) return showToast('Masukkan nominal dulu ya!');
    const wallet = state.wallets.find(w => w.id === document.getElementById('txWalletSelect').value);
    if (!wallet) return showToast('Pilih dompet dulu');

    const catList = DEFAULT_CATEGORIES[formState.type];
    const catObj = catList.find(c => c.id === formState.category) || catList[0];

    state.transactions.unshift({
      id: 'tx_' + Date.now(),
      date: getTodayKey(),
      timestamp: Date.now(),
      type: formState.type,
      actor: formState.actor,
      amount,
      walletId: wallet.id,
      walletName: wallet.name,
      categoryId: catObj.id,
      categoryName: catObj.name,
      categoryIcon: catObj.icon,
      note: document.getElementById('txNoteInput').value.trim()
    });

    wallet.balance = (Number(wallet.balance) || 0) + (formState.type === 'expense' ? -amount : amount);
    saveState();
    document.getElementById('txNoteInput').value = '';
    showToast(`Tersimpan (${formState.actor}: ${formatShort(amount)})!`);
    switchView('home');
  });

  function deleteTransaction(txId) {
    const idx = state.transactions.findIndex(t => t.id === txId);
    if (idx === -1) return;
    const tx = state.transactions[idx];
    const wallet = state.wallets.find(w => w.id === tx.walletId);
    if (wallet) wallet.balance += (tx.type === 'expense' ? tx.amount : -tx.amount);
    state.transactions.splice(idx, 1);
    saveState();
    renderAll();
    showToast('Transaksi dihapus & saldo dikembalikan');
  }

  function renderTxList(containerId, list, allowDelete = false) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!list.length) {
      container.innerHTML = '<div class="empty-state">Belum ada catatan transaksi.</div>';
      return;
    }
    container.innerHTML = list.map(tx => `
      <div class="tx-item">
        <div class="tx-left">
          <div class="tx-icon-box">${tx.categoryIcon || '✦'}</div>
          <div class="tx-meta">
            <div class="tx-title">${tx.note || tx.categoryName}</div>
            <div class="tx-sub">${tx.actor} • ${tx.walletName} • ${tx.date}</div>
          </div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${tx.type}">${tx.type === 'expense' ? '-' : '+'}${formatRupiah(tx.amount)}</div>
          ${allowDelete ? `<button class="tx-del-btn" data-del="${tx.id}">Hapus</button>` : ''}
        </div>
      </div>
    `).join('');

    if (allowDelete) {
      container.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', () => deleteTransaction(btn.dataset.del));
      });
    }
  }

  function renderAnalytics() {
    const currentMonth = getMonthKey();
    const monthExpenses = state.transactions.filter(t => t.type === 'expense' && t.date.startsWith(currentMonth));
    const totalExp = monthExpenses.reduce((s, t) => s + t.amount, 0);

    document.getElementById('coupleBreakdownContainer').innerHTML = ['Suami', 'Istri', 'Bersama'].map(actor => {
      const sum = monthExpenses.filter(t => t.actor === actor).reduce((s, t) => s + t.amount, 0);
      const pct = totalExp > 0 ? Math.round((sum / totalExp) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-meta"><span><strong>${actor}</strong> (${pct}%)</span><span>${formatRupiah(sum)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');

    const catMap = {};
    monthExpenses.forEach(t => { catMap[t.categoryName] = (catMap[t.categoryName] || 0) + t.amount; });
    const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    document.getElementById('categoryBreakdownContainer').innerHTML = sorted.length
      ? sorted.map(([name, sum]) => {
          const pct = totalExp > 0 ? Math.round((sum / totalExp) * 100) : 0;
          return `
            <div class="bar-row">
              <div class="bar-meta"><span>${name} (${pct}%)</span><span>${formatRupiah(sum)}</span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        }).join('')
      : '<div class="empty-state">Belum ada pengeluaran bulan ini.</div>';
  }

  // Modal System
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');

  function openModal(title, htmlContent) {
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalBackdrop.classList.add('open');
  }
  function closeModal() { modalBackdrop.classList.remove('open'); }
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });

  // 4. Tombol "!" Cek Update PWA
  document.getElementById('checkUpdateBtn').addEventListener('click', () => {
    openModal(`Cek Update (${APP_VERSION})`, `
      <p class="muted-desc">Jika Anda baru saja meng-upload file revisi terbaru ke GitHub, tekan tombol di bawah untuk membersihkan cache lama dan memuat versi terbaru. <strong>Data catatan keuangan Anda tetap aman!</strong></p>
      <div class="guide-step">
        <strong>Versi Terpasang Saat Ini</strong>
        <p>Receh ${APP_VERSION} (Mode Offline)</p>
      </div>
      <button class="primary-gold-btn" id="forceUpdateNowBtn">↻ Cek & Perbarui Sekarang</button>
    `);

    document.getElementById('forceUpdateNowBtn').addEventListener('click', async () => {
      showToast('Memeriksa pembaruan...');
      try {
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          for (const reg of regs) {
            await reg.update();
          }
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        showToast('Memuat ulang aplikasi...');
        setTimeout(() => window.location.reload(true), 600);
      } catch {
        window.location.reload();
      }
    });
  });

  // 5. Tombol "?" Panduan & Cara Pakai Lengkap
  document.getElementById('helpGuideBtn').addEventListener('click', () => {
    openModal('Panduan Pakai Receh (?)', `
      <div class="guide-list">
        <div class="guide-step">
          <strong>1. Cara Bedain Transaksi Suami & Istri</strong>
          <p>Saat buka menu <b>Catat (＋)</b>, di bagian atas ada 3 tombol pilihan: <b>Suami</b>, <b>Istri</b>, atau <b>Bersama</b>. Cukup pilih siapa yang belanja sebelum tekan Simpan.</p>
        </div>
        <div class="guide-step">
          <strong>2. Cara Cek Akun / Pengeluaran Sendiri</strong>
          <p>• Buka menu <b>Laporan (⇄)</b> → ubah filter <i>Semua</i> di kanan atas menjadi <b>Suami</b> atau <b>Istri</b>.<br>• Buka menu <b>Analitik (◔)</b> untuk melihat perbandingan persentase Suami vs Istri vs Bersama.</p>
        </div>
        <div class="guide-step">
          <strong>3. Cara Cek Dompet (Tumpukan Kartu)</strong>
          <p>Buka menu <b>Dompet (◫)</b> atau bagian <i>Tumpukan Dompet</i> di Beranda. Ketuk kartunya untuk menggeser ke depan dan melihat saldo tiap rekening.</p>
        </div>
        <div class="guide-step">
          <strong>4. Alur Pemakaian Sehari-hari</strong>
          <p>① Atur target anggaran bulanan di tombol pojok kanan atas.<br>② Setiap jajan/belanja, tekan <b>＋ Catat</b> → pilih nominal cepat → pilih siapa → Simpan.<br>③ Akhir minggu/bulan, buka <b>Laporan (⇄)</b> → tekan <b>Salin Rekap ke WhatsApp</b> untuk kirim ke pasangan.</p>
        </div>
        <div class="guide-step">
          <strong>5. Cara Update Jika Ada Revisi Baru</strong>
          <p>Tekan tombol tanda seru <b>( ! )</b> di bagian atas lalu pilih <b>Cek & Perbarui Sekarang</b>. Data Anda tidak akan hilang.</p>
        </div>
      </div>
      <button class="primary-gold-btn" id="closeGuideOkBtn">Mengerti, Tutup</button>
    `);
    document.getElementById('closeGuideOkBtn').addEventListener('click', closeModal);
  });

  document.getElementById('budgetEditBtn').addEventListener('click', () => {
    openModal('Target Anggaran Bulanan', `
      <label class="field-label">Batas pengeluaran bulanan berdua (Rp)</label>
      <input type="number" id="modalBudgetInput" class="glass-input" value="${state.monthlyBudget}" />
      <button class="primary-gold-btn" id="saveBudgetModalBtn">Simpan Target</button>
    `);
    document.getElementById('saveBudgetModalBtn').addEventListener('click', () => {
      const val = Number(document.getElementById('modalBudgetInput').value);
      if (val > 0) { state.monthlyBudget = val; saveState(); renderAll(); closeModal(); showToast('Target anggaran diperbarui!'); }
    });
  });

  document.getElementById('addWalletModalBtn').addEventListener('click', () => {
    openModal('Tambah Kartu Dompet', `
      <label class="field-label">Nama Dompet / Rekening</label>
      <input type="text" id="newWalletName" class="glass-input" placeholder="Misal: BCA Keluarga / Gopay" />
      <label class="field-label">Pemilik</label>
      <select id="newWalletOwner" class="glass-select">
        <option value="Bersama">Bersama</option>
        <option value="Suami">Suami</option>
        <option value="Istri">Istri</option>
      </select>
      <label class="field-label">Saldo Awal (Rp)</label>
      <input type="number" id="newWalletBal" class="glass-input" value="0" />
      <button class="primary-gold-btn" id="createWalletConfirmBtn">Buat Kartu Dompet</button>
    `);
    document.getElementById('createWalletConfirmBtn').addEventListener('click', () => {
      const name = document.getElementById('newWalletName').value.trim();
      const owner = document.getElementById('newWalletOwner').value;
      const balance = Number(document.getElementById('newWalletBal').value) || 0;
      if (!name) return showToast('Nama dompet wajib diisi');
      state.wallets.push({ id: 'w_' + Date.now(), name, owner, balance, theme: CARD_THEMES[state.wallets.length % CARD_THEMES.length] });
      state.activeWalletIndex = state.wallets.length - 1;
      saveState(); renderAll(); closeModal(); showToast('Kartu dompet ditambahkan!');
    });
  });

  document.getElementById('adjustWalletBalanceBtn').addEventListener('click', () => {
    if (!state.wallets.length) return;
    const current = state.wallets[state.activeWalletIndex % state.wallets.length];
    openModal(`Sesuaikan Saldo: ${current.name}`, `
      <label class="field-label">Saldo Aktual Sekarang (Rp)</label>
      <input type="number" id="adjBalInput" class="glass-input" value="${current.balance}" />
      <button class="primary-gold-btn" id="saveAdjBalBtn">Update Saldo</button>
    `);
    document.getElementById('saveAdjBalBtn').addEventListener('click', () => {
      current.balance = Number(document.getElementById('adjBalInput').value) || 0;
      saveState(); renderAll(); closeModal(); showToast('Saldo dompet disesuaikan!');
    });
  });

  document.getElementById('deleteWalletBtn').addEventListener('click', () => {
    if (state.wallets.length <= 1) return showToast('Minimal harus ada 1 dompet aktif');
    state.wallets.splice(state.activeWalletIndex % state.wallets.length, 1);
    state.activeWalletIndex = 0;
    saveState(); renderAll(); showToast('Kartu dompet dihapus');
  });

  document.getElementById('copyWaReportBtn').addEventListener('click', async () => {
    const currentMonth = getMonthKey();
    const totalBal = state.wallets.reduce((s, w) => s + w.balance, 0);
    const mExp = state.transactions.filter(t => t.type === 'expense' && t.date.startsWith(currentMonth)).reduce((s, t) => s + t.amount, 0);
    const mInc = state.transactions.filter(t => t.type === 'income' && t.date.startsWith(currentMonth)).reduce((s, t) => s + t.amount, 0);
    const text = [
      `✦ *REKAP RECEH BERDUA (${currentMonth})* ✦`,
      `💰 Total Saldo: *${formatRupiah(totalBal)}*`,
      `📥 Pemasukan: ${formatRupiah(mInc)}`,
      `📤 Pengeluaran: ${formatRupiah(mExp)}`,
      `🎯 Target Anggaran: ${formatRupiah(state.monthlyBudget)}`,
      ``,
      `*Rincian Dompet:*`,
      ...state.wallets.map(w => `• ${w.name} (${w.owner}): ${formatRupiah(w.balance)}`),
      ``,
      `_Dicatat offline via Aplikasi Receh ${APP_VERSION}_`
    ].join('\n');
    try { await navigator.clipboard.writeText(text); showToast('Rekap disalin! Siap paste ke WA'); }
    catch { showToast('Gagal menyalin otomatis'); }
  });

  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `receh-backup-${getTodayKey()}.json`; a.click();
    URL.revokeObjectURL(url);
    showToast('File cadangan .JSON diunduh!');
  });

  document.getElementById('importJsonInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (!Array.isArray(imported.transactions)) throw new Error('Invalid');
        const existingIds = new Set(state.transactions.map(t => t.id));
        let addedCount = 0;
        imported.transactions.forEach(tx => {
          if (!existingIds.has(tx.id)) { state.transactions.push(tx); addedCount++; }
        });
        state.transactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        saveState(); renderAll(); showToast(`Berhasil gabung ${addedCount} transaksi baru!`);
      } catch { showToast('Format file JSON tidak valid'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('filterActorSelect').addEventListener('change', renderAll);

  function renderAll() {
    renderHeroAndStrip();
    renderWalletStacks();
    renderRecordForm();
    renderTxList('recentTxList', state.transactions.slice(0, 5), false);
    const filterActor = document.getElementById('filterActorSelect').value;
    const filtered = filterActor === 'ALL' ? state.transactions : state.transactions.filter(t => t.actor === filterActor);
    renderTxList('fullTxList', filtered, true);
    renderAnalytics();
  }

  renderAll();
})();
