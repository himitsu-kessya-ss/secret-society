// hunter.js （統合スケジュール表・+/-10000〜1入力補助・行選択で総戦闘回数反映・30の倍数残り強調・大当たりベスト10両値併記対応）
$(document).ready(function () {
    let globalMechDataList = [];
    let globalRouteData = [];
    let showTomorrowCol = false;
    let isJackpotLoaded = false;
    let selectedBattle = null;

    // 早見表のHTMLを自動生成して埋め込む
    function initHayamiTable() {
        let tbodyHtml = '';
        if (typeof HUNTER_CONFIG !== 'undefined' && HUNTER_CONFIG.hayamiData) {
            HUNTER_CONFIG.hayamiData.forEach(item => {
                tbodyHtml += `<tr><td>${item.day}日</td><td>${item.addVal}</td><td>${item.range}</td></tr>`;
            });
            $('#hayami-data tbody').html(tbodyHtml);
        }
    }

    // 今日の情報をデータから取得
    function getTodayData() {
        const d = new Date().getDate();
        if (typeof HUNTER_CONFIG !== 'undefined' && HUNTER_CONFIG.hayamiData) {
            const target = HUNTER_CONFIG.hayamiData[d - 1] || HUNTER_CONFIG.hayamiData[0];
            return {
                day: target.day,
                addVal: target.addVal,
                range: target.range
            };
        }
        return { day: d, addVal: 111, range: "1 - 100" };
    }

    // 明日の情報をデータから取得（月末の場合は1日にループ）
    function getTomorrowData() {
        const now = new Date();
        const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const d = tomorrowDate.getDate();

        if (typeof HUNTER_CONFIG !== 'undefined' && HUNTER_CONFIG.hayamiData) {
            const target = HUNTER_CONFIG.hayamiData[d - 1] || HUNTER_CONFIG.hayamiData[0];
            return {
                day: target.day,
                addVal: target.addVal,
                range: target.range
            };
        }
        return { day: d, addVal: 111, range: "1 - 100" };
    }

    // 次の30の倍数までの残り戦数を強調表示
    function updateMod30Display(prev) {
        const badge = $('#mod30-display');
        const valEl = badge.find('.mod30-value');
        const nextEl = badge.find('.mod30-next');

        if (isNaN(prev) || prev < 0) {
            badge.removeClass('is-zero');
            valEl.text('-');
            nextEl.text('総戦闘回数を入力');
            return;
        }

        const mod = prev % 30;
        const remain = mod === 0 ? 0 : 30 - mod;

        if (mod === 0) {
            badge.addClass('is-zero');
            valEl.text('★ ご褒美！');
            nextEl.text('30の倍数達成（余り: 0）');
        } else {
            badge.removeClass('is-zero');
            valEl.text(`あと ${remain} 戦`);
            nextEl.text(`30で割った余り: ${mod}`);
        }
    }

    // 行選択ボタン・ヒント表示の同期
    function syncRowSelectionUI() {
        const btn = $('#apply-row-battle-btn');
        const hint = $('#selected-row-hint');

        if (selectedBattle !== null) {
            btn.prop('disabled', false).text(`🎯 総戦闘回数を ${selectedBattle.toLocaleString()} に合わせる`);
            hint.text(`選択中: ${selectedBattle.toLocaleString()}戦（ボタンを押すと数値入力ボックスに反映されます）`);
        } else {
            btn.prop('disabled', true).text('🎯 総戦闘回数をこの行に合わせる');
            hint.text('※行をクリックして選択すると、上のボタンでその戦闘回数に合わせられます。');
        }
    }

    // ① 計算機と＋1500戦スケジュール（今日のHC・スクランブル・明日のHCを1表に統合）の即時反映
    function updateSchedules() {
        const prev = parseInt($('#input-battle').val(), 10);
        const data = getTodayData();
        const tomorrowData = getTomorrowData();

        updateMod30Display(prev);

        const scheduleArea = $('#schedule-area');
        const tbody = document.querySelector('#schedule-table tbody');
        const tomorrowHeader = $('#th-tomorrow-hc-col');

        if (isNaN(prev)) {
            $('#calc-res').text("数値を入力してください");
            selectedBattle = null;
            syncRowSelectionUI();
            scheduleArea.hide();
            return;
        }

        const startBattle = prev + 1;
        const maxBattle = prev + 1500;

        // サブテキストおよびテーブル見出しに実際の周期数値を反映
        if (showTomorrowCol) {
            $('#today-subtext').text(`※本日の加算値（周期: ${data.addVal}）、スクランブル（158戦ごと）、明日のHC（周期: ${tomorrowData.addVal}）を表示しています。`);
        } else {
            $('#today-subtext').text(`※本日の加算値（周期: ${data.addVal}）をベースにHCおよびスクランブル出現タイミングを表示します。`);
        }

        $('#th-today-hc-col').text(`HC（${data.addVal}）`);
        tomorrowHeader.text(`明日のHC（${tomorrowData.addVal}）`);
        tomorrowHeader.toggle(showTomorrowCol);

        // 最初の今日のHC
        const firstHc = Math.floor((prev / data.addVal) + 1) * data.addVal;
        $('#calc-res').html(`今日の最初のHCは <strong style="color:var(--accent-color);">${firstHc.toLocaleString()}</strong> 戦目です`);

        let events = {};

        // 1. 今日のHCの発生タイミングをマッピング
        let currentHc = firstHc;
        let hcCount = 1;
        while (currentHc <= maxBattle) {
            if (currentHc >= startBattle) {
                if (!events[currentHc]) events[currentHc] = { hc: '', scramble: '', tomorrowHc: '' };
                events[currentHc].hc = `${hcCount}回目`;
            }
            currentHc += data.addVal;
            hcCount++;
        }

        // 2. スクランブルの発生タイミングを計算でマッピング（158戦ごと）
        const scrambleInterval = 158;
        let sBattle = Math.floor(prev / scrambleInterval) * scrambleInterval + scrambleInterval;
        let scrambleCount = 1;
        while (sBattle <= maxBattle) {
            if (sBattle >= startBattle) {
                if (!events[sBattle]) events[sBattle] = { hc: '', scramble: '', tomorrowHc: '' };
                events[sBattle].scramble = `${scrambleCount}回目`;
            }
            sBattle += scrambleInterval;
            scrambleCount++;
        }

        // 3. 明日のHCの発生タイミングをマッピング
        let tmCurrentHc = Math.floor((prev / tomorrowData.addVal) + 1) * tomorrowData.addVal;
        let tmHcCount = 1;
        while (tmCurrentHc <= maxBattle) {
            if (tmCurrentHc >= startBattle) {
                if (!events[tmCurrentHc]) events[tmCurrentHc] = { hc: '', scramble: '', tomorrowHc: '' };
                events[tmCurrentHc].tomorrowHc = `${tmHcCount}回目`;
            }
            tmCurrentHc += tomorrowData.addVal;
            tmHcCount++;
        }

        const sortedBattles = Object.keys(events).map(Number).sort((a, b) => a - b);

        tbody.innerHTML = '';
        let renderedCount = 0;
        let foundSelectedInTable = false;

        sortedBattles.forEach(battle => {
            const item = events[battle];

            // 明日のHCが非表示のときは、今日のHCもスクランブルもない行（明日のHCのみの行）は描画しない
            if (!showTomorrowCol && !item.hc && !item.scramble) {
                return;
            }

            const tr = document.createElement('tr');
            tr.dataset.battle = battle;

            const rowClasses = [];
            if (item.hc && item.scramble) {
                rowClasses.push('row-both');
            } else if (item.hc) {
                rowClasses.push('row-hc');
            } else if (item.scramble) {
                rowClasses.push('row-scramble');
            } else {
                rowClasses.push('row-tomorrow-only');
            }

            if (selectedBattle === battle) {
                rowClasses.push('is-selected');
                foundSelectedInTable = true;
            }
            tr.className = rowClasses.join(' ');

            const battleTdClass = item.hc ? 'cell-today-hc-highlight' : '';
            const hcTdClass = item.hc ? 'cell-today-hc-highlight' : '';
            const scrambleTdClass = item.scramble ? 'col-scramble' : '';
            const tomorrowTdClass = item.tomorrowHc ? 'col-tomorrow' : '';

            const tomorrowTdHtml = showTomorrowCol
                ? `<td class="${tomorrowTdClass}">${item.tomorrowHc || 'ー'}</td>`
                : '';

            tr.innerHTML = `
                <td class="${battleTdClass}"><strong>${battle.toLocaleString()}戦</strong></td>
                <td class="${hcTdClass}">${item.hc || 'ー'}</td>
                <td class="${scrambleTdClass}">${item.scramble || 'ー'}</td>
                ${tomorrowTdHtml}
            `;
            tbody.appendChild(tr);
            renderedCount++;
        });

        if (!foundSelectedInTable) {
            selectedBattle = null;
        }
        syncRowSelectionUI();

        if (renderedCount > 0) {
            scheduleArea.show();
        } else {
            scheduleArea.hide();
        }
    }

    // スケジュール表の行クリックで選択
    $('#schedule-table tbody').on('click', 'tr', function () {
        const battle = parseInt($(this).attr('data-battle'), 10);
        if (isNaN(battle)) return;

        $('#schedule-table tbody tr').removeClass('is-selected');
        $(this).addClass('is-selected');
        selectedBattle = battle;
        syncRowSelectionUI();
    });

    // 「総戦闘回数をこの行に合わせる」ボタン
    $('#apply-row-battle-btn').on('click', function () {
        if (selectedBattle === null) return;
        $('#input-battle').val(selectedBattle);
        selectedBattle = null;
        updateSchedules();
    });

    // 入力欄の変更
    $('#input-battle').on('input', function () {
        updateSchedules();
    });

    // +10000 / +1000 / +100 / +10 / +1 / -10000 / -1000 / -100 / -10 / -1 補助ボタン
    $('.inc-btn').on('click', function () {
        const addVal = parseInt($(this).data('add'), 10);
        const currentVal = parseInt($('#input-battle').val(), 10);
        const baseVal = isNaN(currentVal) ? 0 : currentVal;
        const nextVal = Math.max(0, baseVal + addVal);
        $('#input-battle').val(nextVal);
        updateSchedules();
    });

    // 「明日のHCを表示 / 非表示」トグルボタン
    $('#toggle-tomorrow-btn').on('click', function () {
        showTomorrowCol = !showTomorrowCol;
        if (showTomorrowCol) {
            $(this).addClass('active').text('📅 明日のHCを非表示');
        } else {
            $(this).removeClass('active').text('📅 明日のHCを表示');
        }
        updateSchedules();
    });

    // ② 今日のデータ更新（軽量化のため、ここではCSV読み込みを行わない）
    function refreshTodayTab() {
        const data = getTodayData();
        $('#today-info').html(`本日は ${data.day}日： 加算値 <b style="color:var(--accent-color);">${data.addVal}</b> / 出現No <b style="color:var(--accent-color);">${data.range}</b>`);
    }

    // ③ 「今日の大当たり！」表示ボタン押下時のみ読み込み＆描画
    $('#btn-show-jackpot').on('click', function () {
        const area = $('#jackpot-area');
        if (isJackpotLoaded) {
            if (area.is(':visible')) {
                area.hide();
                $(this).text('今日の大当たり！を表示（ベスト10）');
            } else {
                area.show();
                $(this).text('今日の大当たり！を非表示');
            }
            return;
        }

        const data = getTodayData();
        const [min, max] = data.range.split(' - ').map(s => parseInt(s.trim(), 10));
        $('#rank-fame').html('解析中...');
        $('#rank-point').html('解析中...');
        area.show();
        $(this).text('読み込み中...').prop('disabled', true);
        loadAndRankUnits(min, max);
    });

    // CSVパーサー（ダブルクォーテーション対応）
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

    function parseNumber(val) {
        if (!val) return 0;
        let cleaned = String(val).replace(/["',]/g, '').trim();
        let num = parseInt(cleaned, 10);
        return isNaN(num) ? 0 : num;
    }

    function getMechColumnIndices() {
        return {
            nameIdx: 1,      // 機体名
            fameIdx: 14,     // 名声（15番目）
            creditIdx: 18    // クレジット（19番目）
        };
    }

    function calculateCumulativeCost(targetMechName) {
        const { nameIdx, fameIdx, creditIdx } = getMechColumnIndices();

        let targetRow = null;
        for (let i = 0; i < globalRouteData.length; i++) {
            let row = globalRouteData[i];
            if (row && row.some(col => col === targetMechName)) {
                targetRow = row;
                break;
            }
        }

        if (!targetRow) {
            let mechInfo = globalMechDataList.find(row => row && row[nameIdx] === targetMechName);
            if (mechInfo) {
                return {
                    totalFame: parseNumber(mechInfo[fameIdx]),
                    totalCredit: parseNumber(mechInfo[creditIdx])
                };
            }
            return { totalFame: 0, totalCredit: 0 };
        }

        let sumFame = 0;
        let sumCredit = 0;
        let countedMechs = new Set();

        targetRow.forEach(val => {
            if (val && val !== "0" && val !== "-" && val !== "") {
                let mechInfo = globalMechDataList.find(row => row && row[nameIdx] === val);
                if (mechInfo && !countedMechs.has(val)) {
                    countedMechs.add(val);
                    sumFame += parseNumber(mechInfo[fameIdx]);
                    sumCredit += parseNumber(mechInfo[creditIdx]);
                }
            }
        });

        return { totalFame: sumFame, totalCredit: sumCredit };
    }

    function loadAndRankUnits(min, max) {
        const MECH_CSV = "../route/GL)機体一覧 - 機体一覧.csv";
        const ROUTE_CSV = "../route/GL)機体派生ルート_261018 - 派生ルート.csv";

        if (globalMechDataList.length > 0 && globalRouteData.length > 0) {
            processRanking(min, max);
            isJackpotLoaded = true;
            $('#btn-show-jackpot').text('今日の大当たり！を非表示').prop('disabled', false);
            return;
        }

        Promise.all([
            fetch(MECH_CSV).then(res => res.text()),
            fetch(ROUTE_CSV).then(res => res.text())
        ])
            .then(([mechCsv, routeCsv]) => {
                globalMechDataList = parseCSV(mechCsv);
                globalRouteData = parseCSV(routeCsv);
                processRanking(min, max);
                isJackpotLoaded = true;
                $('#btn-show-jackpot').text('今日の大当たり！を非表示').prop('disabled', false);
            })
            .catch(error => {
                $('#unit-error').text("CSV読み込みエラー: " + error.message).show();
                $('#btn-show-jackpot').text('今日の大当たり！を表示（ベスト10）').prop('disabled', false);
            });
    }

    function processRanking(min, max) {
        const { nameIdx } = getMechColumnIndices();

        const validMechs = globalMechDataList.filter(row => {
            if (!row || row.length === 0) return false;
            let no = parseNumber(row[0]);
            return no > 0;
        });

        const filtered = validMechs.filter(row => {
            let no = parseNumber(row[0]);
            return no >= min && no <= max;
        });

        if (filtered.length === 0) {
            $('#unit-error').text(`範囲内の機体が見つかりません(No ${min}-${max})`).show();
            $('#rank-fame').html("データなし");
            $('#rank-point').html("データなし");
            return;
        }
        $('#unit-error').hide();

        let processedUnits = filtered.map(row => {
            let name = row[nameIdx] !== undefined ? row[nameIdx] : "-";
            let costs = calculateCumulativeCost(name);
            return {
                name: name,
                totalFame: costs.totalFame,
                totalCredit: costs.totalCredit
            };
        });

        displayCustomRank(processedUnits, 'totalFame', '#rank-fame');
        displayCustomRank(processedUnits, 'totalCredit', '#rank-point');
    }

    function displayCustomRank(dataArray, sortKey, targetId) {
        // 上位10位まで表示（どちらのランキングでも総名声・総クレジットの両方を併記）
        const sorted = [...dataArray].sort((a, b) => b[sortKey] - a[sortKey]).slice(0, 10);

        let html = '';
        sorted.forEach((u, i) => {
            let fameStr = u.totalFame.toLocaleString();
            let creditStr = u.totalCredit.toLocaleString();
            html += `<div class="unit-card">
                <span class="rank-badge">${i + 1}</span><strong>${u.name}</strong>
                <div class="unit-stats">
                    <span class="stat-fame">総名声: ${fameStr}</span>
                    <span class="stat-credit">総クレジット: ${creditStr}</span>
                </div>
           </div>`;
        });
        $(targetId).html(html);
    }

    // タブ切り替え処理
    $('.tab-btn').on('click', function () {
        $('.tab-btn').removeClass('active');
        $(this).addClass('active');
        const type = $(this).data('type');

        $('#today-tool, #text-content-display, #content-frame, #static-table-area').hide();

        if (type === 'today') {
            $('#today-tool').show();
            refreshTodayTab();
        } else if (type === 'txt') {
            $('#text-content-display').show().text("読み込み中...");
            fetch($(this).data('file')).then(r => r.arrayBuffer()).then(buf => {
                let txt = new TextDecoder('utf-8').decode(buf);
                if (txt.includes('\uFFFD')) txt = new TextDecoder('shift-jis').decode(buf);
                $('#text-content-display').html(txt);
            });
        } else if (type === 'html') {
            $('#content-frame').attr('src', $(this).data('file')).show();
        } else if (type === 'static') {
            $('#static-table-area').show();
        }
    });

    // 初期化実行
    initHayamiTable();
    refreshTodayTab();
    // すでに数値が入力されている場合は即座に反映
    if ($('#input-battle').val()) {
        updateSchedules();
    }
});
