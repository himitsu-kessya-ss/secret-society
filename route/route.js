const MECH_CSV = "./GL)機体一覧 - 機体一覧.csv";
const ROUTE_CSV = "./GL)機体派生ルート_261018 - 派生ルート.csv";

let mechDataList = []; 
let routeData = [];    
let filteredMechList = []; 
let allMachineNames = []; // あいまい検索サジェスト用の機体名リスト
let currentPage = 1;
const itemsPerPage = 100;

// 途中累計コスト計算用に現在のルート機体リストと選択中インデックスを保持
let currentRouteMechNames = [];
let activePartialStartIndex = null;

// 1. 共通ヘッダー読み込み ＆ タブ切り替えの設定
document.addEventListener('DOMContentLoaded', () => {

    // タブ切り替え処理
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.getAttribute('data-target');

            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            button.classList.add('active');
            const targetContent = document.getElementById(targetId);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        });
    });

    // イベントリスナーの結びつけ
    const calcBtn = document.getElementById("calc-btn");
    if (calcBtn) calcBtn.addEventListener("click", searchRoute);

    const searchName = document.getElementById("searchName");
    if (searchName) {
        // 入力するたびにサジェスト候補を動的に絞り込む
        searchName.addEventListener("input", (e) => {
            updateSearchCandidates(e.target.value.trim());
        });

        searchName.addEventListener("keypress", (e) => {
            if (e.key === 'Enter') searchRoute();
        });
    }

    const searchNo = document.getElementById("searchNo");
    if (searchNo) {
        searchNo.addEventListener("keypress", (e) => {
            if (e.key === 'Enter') searchRoute();
        });
    }

    const tableSearchInput = document.getElementById("tableSearchInput");
    if (tableSearchInput) {
        tableSearchInput.addEventListener("input", filterMechTable);
    }

    const prevBtn = document.getElementById("prevBtn");
    if (prevBtn) prevBtn.addEventListener("click", prevPage);

    const nextBtn = document.getElementById("nextBtn");
    if (nextBtn) nextBtn.addEventListener("click", nextPage);

    // ルート構成テーブルの「No」ボタンクリック（イベント委任）
    const tableBody = document.getElementById("tableBody");
    if (tableBody) {
        tableBody.addEventListener("click", (event) => {
            const btn = event.target.closest(".no-select-btn");
            if (!btn) return;
            const startIndex = Number(btn.dataset.index);
            if (!Number.isNaN(startIndex)) {
                togglePartialTotalCost(startIndex);
            }
        });
    }

    // データの読み込み開始
    loadCSVData();
});

// 2. CSVデータの非同期取得
function loadCSVData() {
    Promise.all([
        fetch(MECH_CSV).then(res => res.text()),
        fetch(ROUTE_CSV).then(res => res.text())
    ])
    .then(([mechCsv, routeCsv]) => {
        let rawMechData = parseCSV(mechCsv);
        routeData = parseCSV(routeCsv);

        mechDataList = rawMechData.filter(row => {
            let firstCol = String(row[0] || "").trim().toLowerCase();
            let secondCol = String(row[1] || "").trim().toLowerCase();
            if (firstCol === "no" || firstCol === "機体番号" || secondCol === "機体名") {
                return false;
            }
            return true;
        });

        // 機体名（2列目）を収集してサジェスト用の配列を作成
        allMachineNames = [];
        mechDataList.forEach(row => {
            let mechName = String(row[1] || "").trim();
            if (mechName && !allMachineNames.includes(mechName)) {
                allMachineNames.push(mechName);
            }
        });
        updateSearchCandidates('');

        let validRouteRows = routeData.filter(row => row.length > 2 && row[2] !== "" && row[2] !== "目的派生検索");

        const logBox = document.getElementById("logBox");
        if (logBox) {
            logBox.innerHTML = 
                `【動作確認ログ】<br>` +
                `<span style="color:#69f0ae;">✔ 読み込み成功！</span><br>` +
                `・機体一覧データ: <strong>${mechDataList.length}</strong> 件<br>` +
                `・有効な派生ルート: <strong>${validRouteRows.length}</strong> 件`;
        }

        filteredMechList = mechDataList;
        renderMechTable();
    })
    .catch(error => {
        const logBox = document.getElementById("logBox");
        if (logBox) {
            logBox.innerHTML = `【動作確認ログ】<br><span style="color:#ff6b6b;">読み込みエラー: ${error.message}</span>`;
        }
    });
}

// サジェスト候補リスト（datalist）を動的に更新する関数
function updateSearchCandidates(keyword = '') {
    const datalist = document.getElementById('searchName-candidates');
    if (!datalist) return;
    datalist.innerHTML = '';

    // 入力文字に部分一致する機体名を抽出（最大50件に制限して軽量化）
    const filtered = allMachineNames.filter(name => 
        keyword === '' || name.toLowerCase().includes(keyword.toLowerCase())
    ).slice(0, 50);

    filtered.forEach(name => {
        let option = document.createElement('option');
        option.value = name;
        datalist.appendChild(option);
    });
}

// 3. CSVパーサー（ダブルクォーテーション対応）
function parseCSV(text) {
    let rows = [];
    let currentRow = [];
    let currentVal = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        let char = text[i];
        let nextChar = text[i + 1];

        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                currentVal += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            currentRow.push(currentVal.trim());
            currentVal = "";
        } else if ((char === '\r' && nextChar === '\n') && !inQuotes) {
            currentRow.push(currentVal.trim());
            rows.push(currentRow);
            currentRow = [];
            currentVal = "";
            i++;
        } else if (char === '\n' && !inQuotes) {
            currentRow.push(currentVal.trim());
            rows.push(currentRow);
            currentRow = [];
            currentVal = "";
        } else {
            currentVal += char;
        }
    }
    if (currentVal !== "" || currentRow.length > 0) {
        currentRow.push(currentVal.trim());
        rows.push(currentRow);
    }

    return rows.filter(row => row.length > 0 && row.some(val => val !== ""));
}

// 4. 累積コスト計算関数
function calculateCumulativeCost(targetMechName) {
    let targetRow = null;
    for (let i = 0; i < routeData.length; i++) {
        let row = routeData[i];
        if (row[2] && row[2] === targetMechName) {
            targetRow = row;
            break;
        }
    }
    if (!targetRow) {
        for (let i = 0; i < routeData.length; i++) {
            let row = routeData[i];
            if (row.some((col, colIndex) => colIndex >= 3 && col === targetMechName)) {
                targetRow = row;
                break;
            }
        }
    }

    if (!targetRow) {
        let mechInfo = mechDataList.find(row => row.some(col => col === targetMechName));
        if (mechInfo) {
            let fame = parseInt(String(mechInfo[14]).replace(/,/g, '')) || 0;
            let credit = parseInt(String(mechInfo[18]).replace(/,/g, '')) || 0;
            return { totalFame: fame, totalCredit: credit };
        }
        return { totalFame: 0, totalCredit: 0 };
    }

    let routeNames = [];
    for (let i = 3; i < targetRow.length; i++) {
        let val = targetRow[i];
        if (val && val !== "0" && val !== "-" && val !== "") {
            let existsInMech = mechDataList.some(mechRow => mechRow.includes(val));
            if (existsInMech) {
                if (!routeNames.includes(val)) {
                    routeNames.push(val);
                }
            }
        }
    }

    let sumFame = 0;
    let sumCredit = 0;

    routeNames.forEach(mechName => {
        let mechInfo = mechDataList.find(row => row.some(col => col === mechName));
        if (mechInfo) {
            let fame = parseInt(String(mechInfo[14]).replace(/,/g, '')) || 0;
            let credit = parseInt(String(mechInfo[18]).replace(/,/g, '')) || 0;
            sumFame += fame;
            sumCredit += credit;
        }
    });

    return { totalFame: sumFame, totalCredit: sumCredit };
}

// ▼ NT列の値に応じて背景色用クラスを判定するヘルパー関数
function getNtCellClass(ntValue) {
    if (!ntValue) return "";
    let valStr = String(ntValue).trim();
    if (valStr.startsWith("NT")) {
        return "nt-cell-blue"; // 薄水色
    } else if (valStr.startsWith("強")) {
        return "nt-cell-red";  // 薄赤色
    }
    return "";
}

// ▼ 途中累計コスト表示をリセットする関数
function resetPartialTotalCost() {
    activePartialStartIndex = null;
    const box = document.getElementById("partialTotalBox");
    if (box) {
        box.style.display = "none";
    }
    const creditEl = document.getElementById("partialTotalCredit");
    const fameEl = document.getElementById("partialTotalFame");
    const rangeEl = document.getElementById("partialRangeText");
    if (creditEl) creditEl.innerText = "0";
    if (fameEl) fameEl.innerText = "0";
    if (rangeEl) rangeEl.innerText = "対象区間： -";

    updateRouteRowHighlights();
}

// ▼ 選択中の途中開始インデックスに応じて行・ボタンの見た目を更新する関数
function updateRouteRowHighlights() {
    const buttons = document.querySelectorAll("#tableBody .no-select-btn");
    buttons.forEach(btn => {
        const idx = Number(btn.dataset.index);
        btn.classList.toggle("is-active", activePartialStartIndex === idx);
    });

    const rows = document.querySelectorAll("#tableBody tr[data-route-index]");
    rows.forEach(tr => {
        const idx = Number(tr.dataset.routeIndex);
        tr.classList.remove("is-partial-start", "is-partial-included");
        if (activePartialStartIndex !== null && idx >= activePartialStartIndex) {
            if (idx === activePartialStartIndex) {
                tr.classList.add("is-partial-start");
            } else {
                tr.classList.add("is-partial-included");
            }
        }
    });
}

// ▼ 選択した機体は所持済み前提で、次の派生機体から末尾までの累計クレジット・名声を計算して表示する関数
function togglePartialTotalCost(startIndex) {
    if (
        startIndex < 0 ||
        startIndex >= currentRouteMechNames.length ||
        currentRouteMechNames.length === 0
    ) {
        return;
    }

    // 同じ「No」ボタンを再度押した場合は非表示に戻す
    if (activePartialStartIndex === startIndex) {
        resetPartialTotalCost();
        return;
    }

    activePartialStartIndex = startIndex;
    const ownedMechName = currentRouteMechNames[startIndex];
    const targetNames = currentRouteMechNames.slice(startIndex + 1);

    let partialCredit = 0;
    let partialFame = 0;

    targetNames.forEach(mechName => {
        const mechInfo = mechDataList.find(row => row.some(col => col === mechName));
        if (mechInfo) {
            const creditNum = parseInt(String(mechInfo[18]).replace(/,/g, '')) || 0;
            const fameNum = parseInt(String(mechInfo[14]).replace(/,/g, '')) || 0;
            partialCredit += creditNum;
            partialFame += fameNum;
        }
    });

    const box = document.getElementById("partialTotalBox");
    const titleEl = document.getElementById("partialTotalTitle");
    const rangeEl = document.getElementById("partialRangeText");
    const creditEl = document.getElementById("partialTotalCredit");
    const fameEl = document.getElementById("partialTotalFame");

    const ownedNo = startIndex + 1;

    if (titleEl) {
        titleEl.innerText = `▼ 派生ルート総合計コスト（No.${ownedNo}「${ownedMechName}」所持前提・中略）`;
    }

    if (rangeEl) {
        if (targetNames.length === 0) {
            rangeEl.innerText = `所持機体： No.${ownedNo}（${ownedMechName}）／後続の派生機体はありません`;
        } else {
            const firstTargetNo = startIndex + 2;
            const lastTargetNo = currentRouteMechNames.length;
            const firstTargetName = targetNames[0];
            const lastTargetName = targetNames[targetNames.length - 1];
            rangeEl.innerText = `所持機体： No.${ownedNo}（${ownedMechName}） → 計算対象： No.${firstTargetNo}（${firstTargetName}）〜 No.${lastTargetNo}（${lastTargetName}）［${targetNames.length}機体分］`;
        }
    }

    if (creditEl) {
        creditEl.innerText = partialCredit.toLocaleString();
    }
    if (fameEl) {
        fameEl.innerText = partialFame.toLocaleString();
    }
    if (box) {
        box.style.display = "block";
    }

    updateRouteRowHighlights();
}

// 5. 機体一覧テーブルのレンダリング（ページネーション対応）
function renderMechTable() {
    const tbody = document.getElementById("fullTableBody");
    const countDisplay = document.getElementById("mechCountDisplay");
    const paginationBox = document.getElementById("paginationBox");

    if (!tbody) return;

    countDisplay.innerText = `全 ${filteredMechList.length} 件`;

    if (filteredMechList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="27" style="padding: 20px; color: #ff6b6b;">一致する機体が見つかりませんでした。</td></tr>`;
        if (paginationBox) paginationBox.style.display = "none";
        return;
    }

    const totalPages = Math.ceil(filteredMechList.length / itemsPerPage);
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const endIdx = startIdx + itemsPerPage;
    const pageData = filteredMechList.slice(startIdx, endIdx);

    let tableHtml = "";
    pageData.forEach((mechRow, idx) => {
        let rowNo = startIdx + idx + 1;
        let mechNo = mechRow[0] !== undefined ? mechRow[0] : "-"; // 1列目：機体No.
        let mechName = mechRow[1] !== undefined ? mechRow[1] : "-";
        let transform = mechRow[2] !== undefined ? mechRow[2] : "-";
        let hp = mechRow[3] !== undefined ? mechRow[3] : "-";
        let armor = mechRow[4] !== undefined ? mechRow[4] : "-";
        let mobility = mechRow[5] !== undefined ? mechRow[5] : "-";
        let search = mechRow[6] !== undefined ? mechRow[6] : "-";
        let en = mechRow[7] !== undefined ? mechRow[7] : "-";
        let weight = mechRow[8] !== undefined ? mechRow[8] : "-";
        let intuition = mechRow[9] !== undefined ? mechRow[9] : "-";
        let control = mechRow[10] !== undefined ? mechRow[10] : "-";
        let closeAtk = mechRow[11] !== undefined ? mechRow[11] : "-";
        let midAtk = mechRow[12] !== undefined ? mechRow[12] : "-";
        let longAtk = mechRow[13] !== undefined ? mechRow[13] : "-";
        let fame = mechRow[14] !== undefined ? mechRow[14] : "0";
        let nt = mechRow[15] !== undefined ? mechRow[15] : "-";
        let size = mechRow[16] !== undefined ? mechRow[16] : "-";
        let cost = mechRow[17] !== undefined ? mechRow[17] : "0";
        let credit = mechRow[18] !== undefined ? mechRow[18] : "0";
        let land = mechRow[19] !== undefined ? mechRow[19] : "-";
        let water = mechRow[20] !== undefined ? mechRow[20] : "-";
        let space = mechRow[21] !== undefined ? mechRow[21] : "-";
        let air = mechRow[22] !== undefined ? mechRow[22] : "-";
        let type = mechRow[23] !== undefined ? mechRow[23] : "-";

        let costCalc = calculateCumulativeCost(mechName);
        let ntClass = getNtCellClass(nt); // 背景色クラスの判定

        tableHtml += `
            <tr>
                <td>${rowNo}</td>
                <td>${mechNo}</td>
                <td class="name-col">${mechName}</td>
                <td>${transform}</td>
                <td>${hp}</td>
                <td>${armor}</td>
                <td>${mobility}</td>
                <td>${search}</td>
                <td>${en}</td>
                <td>${weight}</td>
                <td>${intuition}</td>
                <td>${control}</td>
                <td>${closeAtk}</td>
                <td>${midAtk}</td>
                <td>${longAtk}</td>
                <td>${fame}</td>
                <td class="${ntClass}">${nt}</td>
                <td>${size}</td>
                <td>${cost}</td>
                <td>${credit}</td>
                <td>${land}</td>
                <td>${water}</td>
                <td>${space}</td>
                <td>${air}</td>
                <td class="name-col">${type}</td>
                <td class="cost-col">${costCalc.totalFame.toLocaleString()}</td>
                <td class="cost-col">${costCalc.totalCredit.toLocaleString()}</td>
            </tr>
        `;
    });

    tbody.innerHTML = tableHtml;

    if (paginationBox && totalPages > 1) {
        paginationBox.style.display = "flex";
        document.getElementById("pageInfo").innerText = `${currentPage} / ${totalPages} ページ (全 ${filteredMechList.length}件)`;
        document.getElementById("prevBtn").disabled = (currentPage === 1);
        document.getElementById("nextBtn").disabled = (currentPage === totalPages);
    } else if (paginationBox) {
        paginationBox.style.display = "none";
    }
}

function filterMechTable() {
    const keyword = document.getElementById("tableSearchInput").value.trim().toLowerCase();
    if (!keyword) {
        filteredMechList = mechDataList;
    } else {
        filteredMechList = mechDataList.filter(row => {
            let noStr = String(row[0] || "").toLowerCase();
            let nameStr = String(row[1] || "").toLowerCase();
            let typeStr = String(row[23] || "").toLowerCase();
            return noStr.includes(keyword) || nameStr.includes(keyword) || typeStr.includes(keyword);
        });
    }
    currentPage = 1;
    renderMechTable();
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderMechTable();
        const container = document.getElementById("fullMechTable")?.parentElement;
        if (container) container.scrollTop = 0;
    }
}

function nextPage() {
    const totalPages = Math.ceil(filteredMechList.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderMechTable();
        const container = document.getElementById("fullMechTable")?.parentElement;
        if (container) container.scrollTop = 0;
    }
}

// 6. 派生ルート検索処理（完全一致を最優先する検索ロジック）
function searchRoute() {
    currentRouteMechNames = [];
    resetPartialTotalCost();

    if (mechDataList.length === 0 || routeData.length === 0) {
        alert("まだデータの読み込みが完了していません。");
        return;
    }

    const rawNameKeyword = document.getElementById("searchName").value.trim();
    const nameKeyword = rawNameKeyword.toLowerCase();
    const noKeyword = document.getElementById("searchNo").value.trim().toLowerCase();

    if (!rawNameKeyword && !noKeyword) {
        alert("「機体名」または「機体No.」のどちらかを入力してください。");
        return;
    }

    let targetRow = null;

    // 1. 機体No.による検索
    if (noKeyword) {
        for (let i = 0; i < routeData.length; i++) {
            let row = routeData[i];
            let rowNo = String(row[1] || "").trim().toLowerCase();
            if (rowNo && rowNo === noKeyword) {
                targetRow = row;
                break;
            }
        }
        if (!targetRow) {
            for (let i = 0; i < routeData.length; i++) {
                let row = routeData[i];
                let rowNo = String(row[1] || "").trim().toLowerCase();
                if (rowNo && rowNo.includes(noKeyword)) {
                    targetRow = row;
                    break;
                }
            }
        }
    }

    // 2. 機体名による検索：【完全一致】を最優先で探索（「ハイザック」なら「マリン・ハイザック」ではなく「ハイザック」を正確に取得）
    if (!targetRow && rawNameKeyword) {
        for (let i = 0; i < routeData.length; i++) {
            let row = routeData[i];
            let targetName = String(row[2] || "").trim();
            if (targetName && targetName === rawNameKeyword) {
                targetRow = row;
                break;
            }
        }
    }

    // 3. 次に、目的機体名（2列目）の部分一致で探索
    if (!targetRow && nameKeyword) {
        for (let i = 0; i < routeData.length; i++) {
            let row = routeData[i];
            let targetName = String(row[2] || "").trim().toLowerCase();
            if (targetName && targetName.includes(nameKeyword)) {
                targetRow = row;
                break;
            }
        }
    }

    // 4. 最後に、派生ルートの途中（3列目以降）に含まれる機体名での部分一致検索
    if (!targetRow && nameKeyword) {
        for (let i = 0; i < routeData.length; i++) {
            let row = routeData[i];
            let foundInRoute = false;
            for (let colIndex = 3; colIndex < row.length; colIndex++) {
                let colVal = String(row[colIndex] || "").trim().toLowerCase();
                if (colVal && colVal.includes(nameKeyword)) {
                    foundInRoute = true;
                    break;
                }
            }
            if (foundInRoute) {
                targetRow = row;
                break;
            }
        }
    }

    if (!targetRow) {
        document.getElementById("routeDisplay").innerText = "派生ルート：見つかりませんでした";
        document.getElementById("tableBody").innerHTML = `<tr><td colspan="27" style="padding: 20px; color: #ff6b6b;">指定された条件に一致する派生ルートが見つかりませんでした。</td></tr>`;
        document.getElementById("totalCredit").innerText = "0";
        document.getElementById("totalFame").innerText = "0";
        return;
    }

    let routeNames = [];
    for (let i = 3; i < targetRow.length; i++) {
        let val = targetRow[i];
        if (val && val !== "0" && val !== "-" && val !== "") {
            let existsInMech = mechDataList.some(mechRow => mechRow.includes(val));
            if (existsInMech) {
                if (!routeNames.includes(val)) {
                    routeNames.push(val);
                }
            }
        }
    }

    if (routeNames.length === 0) {
        document.getElementById("routeDisplay").innerText = "派生ルート：有効なルートが見つかりませんでした";
        document.getElementById("tableBody").innerHTML = `<tr><td colspan="27" style="padding: 20px; color: #ff6b6b;">有効な派生ルートデータが見つかりませんでした。</td></tr>`;
        document.getElementById("totalCredit").innerText = "0";
        document.getElementById("totalFame").innerText = "0";
        return;
    }

    currentRouteMechNames = [...routeNames];
    document.getElementById("routeDisplay").innerText = "派生ルート：" + routeNames.join(" ⇒ ");

    let tableHtml = "";
    let totalCredit = 0;
    let totalFame = 0;

    routeNames.forEach((mechName, index) => {
        let mechInfo = mechDataList.find(row => {
            return row.some(col => col === mechName);
        });

        if (mechInfo) {
            let mechNo = mechInfo[0] !== undefined ? mechInfo[0] : "-"; // 1列目：機体No.
            let transform = mechInfo[2] !== undefined ? mechInfo[2] : "-";
            let hp = mechInfo[3] !== undefined ? mechInfo[3] : "-";
            let armor = mechInfo[4] !== undefined ? mechInfo[4] : "-";
            let mobility = mechInfo[5] !== undefined ? mechInfo[5] : "-";
            let search = mechInfo[6] !== undefined ? mechInfo[6] : "-";
            let en = mechInfo[7] !== undefined ? mechInfo[7] : "-";
            let weight = mechInfo[8] !== undefined ? mechInfo[8] : "-";
            let intuition = mechInfo[9] !== undefined ? mechInfo[9] : "-";
            let control = mechInfo[10] !== undefined ? mechInfo[10] : "-";
            let closeAtk = mechInfo[11] !== undefined ? mechInfo[11] : "-";
            let midAtk = mechInfo[12] !== undefined ? mechInfo[12] : "-";
            let longAtk = mechInfo[13] !== undefined ? mechInfo[13] : "-";
            let fame = mechInfo[14] !== undefined ? mechInfo[14] : "0";
            let nt = mechInfo[15] !== undefined ? mechInfo[15] : "-";
            let size = mechInfo[16] !== undefined ? mechInfo[16] : "-";
            let cost = mechInfo[17] !== undefined ? mechInfo[17] : "0";
            let credit = mechInfo[18] !== undefined ? mechInfo[18] : "0";
            let land = mechInfo[19] !== undefined ? mechInfo[19] : "-";
            let water = mechInfo[20] !== undefined ? mechInfo[20] : "-";
            let space = mechInfo[21] !== undefined ? mechInfo[21] : "-";
            let air = mechInfo[22] !== undefined ? mechInfo[22] : "-";
            let type = mechInfo[23] !== undefined ? mechInfo[23] : "-";

            let creditNum = parseInt(String(credit).replace(/,/g, '')) || 0;
            let fameNum = parseInt(String(fame).replace(/,/g, '')) || 0;
            totalCredit += creditNum;
            totalFame += fameNum;

            let costCalc = calculateCumulativeCost(mechName);
            let ntClass = getNtCellClass(nt); // 背景色クラスの判定

            tableHtml += `
                <tr data-route-index="${index}">
                    <td><button type="button" class="no-select-btn" data-index="${index}" title="この機体を所持している前提での派生累計コストを表示">${index + 1}</button></td>
                    <td>${mechNo}</td>
                    <td class="name-col">${mechName}</td>
                    <td>${transform}</td>
                    <td>${hp}</td>
                    <td>${armor}</td>
                    <td>${mobility}</td>
                    <td>${search}</td>
                    <td>${en}</td>
                    <td>${weight}</td>
                    <td>${intuition}</td>
                    <td>${control}</td>
                    <td>${closeAtk}</td>
                    <td>${midAtk}</td>
                    <td>${longAtk}</td>
                    <td>${fame}</td>
                    <td class="${ntClass}">${nt}</td>
                    <td>${size}</td>
                    <td>${cost}</td>
                    <td>${credit}</td>
                    <td>${land}</td>
                    <td>${water}</td>
                    <td>${space}</td>
                    <td>${air}</td>
                    <td class="name-col">${type}</td>
                    <td class="cost-col">${costCalc.totalFame.toLocaleString()}</td>
                    <td class="cost-col">${costCalc.totalCredit.toLocaleString()}</td>
                </tr>
            `;
        } else {
            tableHtml += `
                <tr data-route-index="${index}">
                    <td><button type="button" class="no-select-btn" data-index="${index}" title="この機体を所持している前提での派生累計コストを表示">${index + 1}</button></td>
                    <td>-</td>
                    <td class="name-col">${mechName}</td>
                    <td colspan="24" style="color: #ff6b6b;">「機体一覧」CSVに詳細データが見つかりません</td>
                </tr>
            `;
        }
    });

    const tableBody = document.getElementById("tableBody");
    if (tableBody) tableBody.innerHTML = tableHtml;

    const totalCreditEl = document.getElementById("totalCredit");
    if (totalCreditEl) totalCreditEl.innerText = totalCredit.toLocaleString();

    const totalFameEl = document.getElementById("totalFame");
    if (totalFameEl) totalFameEl.innerText = totalFame.toLocaleString();
}
