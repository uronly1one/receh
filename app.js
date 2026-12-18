(() => {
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
  let formState = {
    type: 'expense',
    actor: 'Suami',
    category: 'dapur'
  };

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

  // Navigation & Collapsible Sidebar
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
    renderAll();
  }

  document.querySelectorAll('.rail-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('quickAddFromHomeBtn').addEventListener('click', () => switchView('record'));
  document.getElementById('openWalletsTabBtn').addEventListener('click', () => switchView('wallets'));
  document.getElementById('seeAllHistoryBtn').addEventListener('click', () => switchView('report'));

  // Render Dashboard (Hero Arc + 7-Day Strip)
  function renderHeroAndStrip() {
    const now = new Date();
    const monthNames = ['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'];
    document.getElementById('currentMonthLabel').textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    document.getElementById('headerGoalShort').textContent = formatShort(state.monthlyBudget);

    const totalBalance = state.wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
    document.getElementById('totalBalanceDisplay').textContent = formatRupiah(totalBalance);

    const currentMonth = getMonthKey(now);
    const todayKey = getTodayKey(now);

    let monthExpense = 0;
    let monthIncome = 0;
    let todayExpense = 0;

    state.transactions.forEach(tx => {
      if (tx.date.startsWith(currentMonth)) {
        if (tx.type === 'expense') monthExpense += tx.amount;
        if (tx.type === 'income') monthIncome += tx.amount;
      }
      if (tx.date === todayKey && tx.type === 'expense') {
        todayExpense += tx.amount;
      }
    });

    document.getElementById('todaySpentDisplay').textContent = formatRupiah(todayExpense);
    document.getElementById('monthIncomeDisplay').textContent = formatRupiah(monthIncome);
    document.getElementById('budgetSubDisplay').textContent = `Terpakai ${formatRupiah(monthExpense)} / ${formatRupiah(state.monthlyBudget)}`;

    // Arc Calculation (270 deg = 330px of r=70 circumference ~440)
    const pct = state.monthlyBudget > 0 ? Math.min(100, Math.round((monthExpense / state.monthlyBudget) * 100)) : 0;
    const arcLen = (pct / 100) * 330;
    document.getElementById('budgetArcCircle').style.strokeDasharray = `${arcLen} 440`;
    document.getElementById('budgetPctDisplay').textContent = `${pct}%`;

    const moodEl = document.getElementById('walletMoodEmoji');
    if (pct <= 55) moodEl.textContent = '😊';
    else if (pct <= 85) moodEl.textContent = '😐';
    else moodEl.textContent = '😟';

    // 7-Day Activity Strip
    const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const weekContainer = document.getElementById('weekDaysContainer');
    weekContainer.innerHTML = '';
    let noSpendCount = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getTodayKey(d);
      const dayTxs = state.transactions.filter(t => t.date === key && t.type === 'expense');
      const isToday = i === 0;
      if (dayTxs.length === 0) noSpendCount++;

      const node = document.createElement('div');
      node.className = 'day-node';
      const statusClass = dayTxs.length > 0 ? 'has-tx' : 'no-spend';
      const symbol = dayTxs.length > 0 ? '•' : '✓';
      node.innerHTML = `
        <div class="day-ring ${statusClass} ${isToday ? 'today' : ''}">${symbol}</div>
        <span class="day-name">${dayLabels[d.getDay()]}</span>
      `;
      weekContainer.appendChild(node);
    }
    document.getElementById('noSpendStreakBadge').textContent = `${noSpendCount} Hari Hemat`;
  }

  // Smooth Animated Stacked Cards Renderer
  function cycleWalletStack() {
    if (state.wallets.length <= 1) return;
    state.activeWalletIndex = (state.activeWalletIndex + 1) % state.wallets.length;
    saveState();
    renderWalletStacks();
  }

  function renderStackInto(containerId, compact = false) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    const total = state.wallets.length;
    if (total === 0) {
      container.innerHTML = '<div class="empty-state">Belum ada dompet. Tambahkan dompet baru.</div>';
      return;
    }

    const activeIdx = state.activeWalletIndex % total;

    state.wallets.forEach((wallet, idx) => {
      // Relative position in circular stack
      const relPos = (idx - activeIdx + total) % total;
      const posAttr = relPos <= 3 ? String(relPos) : 'hidden';

      const card = document.createElement('div');
      card.className = `stack-card ${wallet.theme || 'card-theme-gold'}`;
      card.dataset.pos = posAttr;
      card.innerHTML = `
        <div class="stack-card-top">
          <span class="stack-wallet-title">${wallet.name}</span>
          <span class="stack-owner-tag">${wallet.owner}</span>
        </div>
        <div class="stack-card-bottom">
          <div>
            <div class="stack-balance">${formatRupiah(wallet.balance)}</div>
          </div>
          <span class="stack-hint">${relPos === 0 && total > 1 ? `Ketuk geser (${activeIdx + 1}/${total})` : ''}</span>
        </div>
      `;
      card.addEventListener('click', () => cycleWalletStack());
      container.appendChild(card);
    });
  }

  function renderWalletStacks() {
    renderStackInto('homeWalletStack', true);
    renderStackInto('fullWalletStack', false);

    // Update Active Wallet Detail in Wallets View
    const total = state.wallets.length;
    if (total > 0) {
      const current = state.wallets[state.activeWalletIndex % total];
      document.getElementById('selectedWalletName').textContent = current.name;
      document.getElementById('selectedWalletOwner').textContent = current.owner;
      document.getElementById('selectedWalletBalance').textContent = formatRupiah(current.balance);
    }
  }

  // Record Form Setup
  function renderRecordForm() {
    const walletSel = document.getElementById('txWalletSelect');
    walletSel.innerHTML = state.wallets.map(w =>
      `<option value="${w.id}">${w.name} (${w.owner}) — ${formatShort(w.balance)}</option>`
    ).join('');

    const catGrid = document.getElementById('categoryGrid');
    const cats = DEFAULT_CATEGORIES[formState.type];
    if (!cats.some(c => c.id === formState.category)) {
      formState.category = cats[0].id;
    }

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

  // Oasis Quick Wheel Selection
  const amountInput = document.getElementById('txAmountInput');
  document.querySelectorAll('#amountWheel .wheel-item').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#amountWheel .wheel-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const val = Number(btn.dataset.val);
      amountInput.value = val.toLocaleString('id-ID');
    });
  });

  amountInput.addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '');
    e.target.value = digits ? Number(digits).toLocaleString('id-ID') : '';
    document.querySelectorAll('#amountWheel .wheel-item').forEach(b => b.classList.remove('active'));
  });

  document.getElementById('saveTxBtn').addEventListener('click', () => {
    const rawDigits = amountInput.value.replace(/\D/g, '');
    const amount = Number(rawDigits);
    if (!amount || amount <= 0) {
      showToast('Masukkan nominal yang valid dulu ya!');
      return;
    }

    const walletId = document.getElementById('txWalletSelect').value;
    const wallet = state.wallets.find(w => w.id === walletId);
    if (!wallet) {
      showToast('Pilih dompet terlebih dahulu');
      return;
    }

    const note = document.getElementById('txNoteInput').value.trim();
    const catList = DEFAULT_CATEGORIES[formState.type];
    const catObj = catList.find(c => c.id === formState.category) || catList[0];

    const tx = {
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
      note
    };

    if (formState.type === 'expense') {
      wallet.balance = (Number(wallet.balance) || 0) - amount;
    } else {
      wallet.balance = (Number(wallet.balance) || 0) + amount;
    }

    state.transactions.unshift(tx);
    saveState();

    document.getElementById('txNoteInput').value = '';
    showToast(`Tersimpan (${formState.actor}: ${formatShort(amount)})!`);
    switchView('home');
  });

  // Delete Transaction
  function deleteTransaction(txId) {
    const idx = state.transactions.findIndex(t => t.id === txId);
    if (idx === -1) return;
    const tx = state.transactions[idx];
    const wallet = state.wallets.find(w => w.id === tx.walletId);
    if (wallet) {
      if (tx.type === 'expense') wallet.balance += tx.amount;
      else wallet.balance -= tx.amount;
    }
    state.transactions.splice(idx, 1);
    saveState();
    renderAll();
    showToast('Transaksi dihapus & saldo dikembalikan');
  }

  // Render Transaction Lists
  function renderTxList(containerId, list, allowDelete = false) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!list.length) {
      container.innerHTML = '<div class="empty-state">Belum ada catatan transaksi. Yuk mulai catat berdua!</div>';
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

  // Render Analytics
  function renderAnalytics() {
    const currentMonth = getMonthKey();
    const monthExpenses = state.transactions.filter(t => t.type === 'expense' && t.date.startsWith(currentMonth));
    const totalExp = monthExpenses.reduce((s, t) => s + t.amount, 0);

    // Couple Breakdown
    const actors = ['Suami', 'Istri', 'Bersama'];
    const coupleContainer = document.getElementById('coupleBreakdownContainer');
    coupleContainer.innerHTML = actors.map(actor => {
      const sum = monthExpenses.filter(t => t.actor === actor).reduce((s, t) => s + t.amount, 0);
      const pct = totalExp > 0 ? Math.round((sum / totalExp) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-meta">
            <span><strong>${actor}</strong> (${pct}%)</span>
            <span>${formatRupiah(sum)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');

    // Category Breakdown
    const catMap = {};
    monthExpenses.forEach(t => {
      catMap[t.categoryName] = (catMap[t.categoryName] || 0) + t.amount;
    });
    const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const catContainer = document.getElementById('categoryBreakdownContainer');

    if (!sortedCats.length) {
      catContainer.innerHTML = '<div class="empty-state">Belum ada pengeluaran bulan ini.</div>';
    } else {
      catContainer.innerHTML = sortedCats.map(([name, sum]) => {
        const pct = totalExp > 0 ? Math.round((sum / totalExp) * 100) : 0;
        return `
          <div class="bar-row">
            <div class="bar-meta">
              <span>${name} (${pct}%)</span>
              <span>${formatRupiah(sum)}</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');
    }
  }

  // Modal System (Budget Edit, Add Wallet, Adjust Wallet)
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');

  function openModal(title, htmlContent) {
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalBackdrop.classList.add('open');
  }

  function closeModal() {
    modalBackdrop.classList.remove('open');
  }

  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.getElementById('budgetEditBtn').addEventListener('click', () => {
    openModal('Target Anggaran Bulanan', `
      <label class="field-label">Batas pengeluaran bulanan berdua (Rp)</label>
      <input type="number" id="modalBudgetInput" class="glass-input" value="${state.monthlyBudget}" />
      <button class="primary-gold-btn" id="saveBudgetModalBtn">Simpan Target</button>
    `);
    document.getElementById('saveBudgetModalBtn').addEventListener('click', () => {
      const val = Number(document.getElementById('modalBudgetInput').value);
      if (val > 0) {
        state.monthlyBudget = val;
        saveState();
        renderAll();
        closeModal();
        showToast('Target anggaran diperbarui!');
      }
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
      const theme = CARD_THEMES[state.wallets.length % CARD_THEMES.length];
      state.wallets.push({ id: 'w_' + Date.now(), name, owner, balance, theme });
      state.activeWalletIndex = state.wallets.length - 1;
      saveState();
      renderAll();
      closeModal();
      showToast('Kartu dompet ditambahkan!');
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
      saveState();
      renderAll();
      closeModal();
      showToast('Saldo dompet disesuaikan!');
    });
  });

  document.getElementById('deleteWalletBtn').addEventListener('click', () => {
    if (state.wallets.length <= 1) {
      return showToast('Minimal harus ada 1 dompet aktif');
    }
    const idx = state.activeWalletIndex % state.wallets.length;
    state.wallets.splice(idx, 1);
    state.activeWalletIndex = 0;
    saveState();
    renderAll();
    showToast('Kartu dompet dihapus');
  });

  // WhatsApp Summary Copy & JSON Backup/Merge
  document.getElementById('copyWaReportBtn').addEventListener('click', async () => {
    const currentMonth = getMonthKey();
    const totalBal = state.wallets.reduce((s, w) => s + w.balance, 0);
    const mExp = state.transactions.filter(t => t.type === 'expense' && t.date.startsWith(currentMonth)).reduce((s, t) => s + t.amount, 0);
    const mInc = state.transactions.filter(t => t.type === 'income' && t.date.startsWith(currentMonth)).reduce((s, t) => s + t.amount, 0);

    const text = [
      `✦ *REKAP RECEH BERDUA (${currentMonth})* ✦`,
      `💰 Total Saldo: *${formatRupiah(totalBal)}*`,
      `📥 Pemasukan Bulan Ini: ${formatRupiah(mInc)}`,
      `📤 Pengeluaran Bulan Ini: ${formatRupiah(mExp)}`,
      `🎯 Target Anggaran: ${formatRupiah(state.monthlyBudget)}`,
      ``,
      `*Rincian Dompet:*`,
      ...state.wallets.map(w => `• ${w.name} (${w.owner}): ${formatRupiah(w.balance)}`),
      ``,
      `_Dicatat offline via Aplikasi Receh_`
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('Rekap disalin! Siap paste ke WhatsApp');
    } catch {
      showToast('Gagal menyalin otomatis');
    }
  });

  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receh-backup-${getTodayKey()}.json`;
    a.click();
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
        // Merge unique transactions by ID so husband & wife records combine cleanly
        const existingIds = new Set(state.transactions.map(t => t.id));
        let addedCount = 0;
        imported.transactions.forEach(tx => {
          if (!existingIds.has(tx.id)) {
            state.transactions.push(tx);
            addedCount++;
          }
        });
        state.transactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        saveState();
        renderAll();
        showToast(`Berhasil gabung ${addedCount} transaksi baru!`);
      } catch {
        showToast('Format file JSON tidak valid');
      }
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
    const filtered = filterActor === 'ALL'
      ? state.transactions
      : state.transactions.filter(t => t.actor === filterActor);
    renderTxList('fullTxList', filtered, true);
    renderAnalytics();
  }

  renderAll();
})();
