// UI 관리
let currentStep = 1;
let selectedMapSize = null;
let selectedShips = []; // 선택된 함선 목록 (shipId 배열)
let placedShips = []; // 배치된 함선 목록
let selectedShipForPlacement = null;
let placementRotation = 0;
let selectedTypeFilter = 'all'; // 유형별 필터 상태
let showAllShipDetails = false; // 설명 일괄 표시 상태

// 게임 설정 상태
const setupState = {
    mapSize: null,
    selectedShipIds: [],
    placedShips: []
};

// 화면 전환
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
    });
    document.getElementById(screenId).classList.remove('hidden');
}

// 단계 전환
function showStep(stepNumber) {
    // 모든 단계 숨기기
    document.querySelectorAll('.setup-step').forEach(step => {
        step.classList.remove('active');
    });
    
    // 선택한 단계 표시
    document.getElementById(`step${stepNumber}`).classList.add('active');
    
    // 네비게이션 바 업데이트
    updateNavigationBar(stepNumber);
    
    // 네비게이션 버튼 업데이트
    updateNavigationButtons(stepNumber);
    
    // 단계별 데이터 로드
    loadStepData(stepNumber);
}

// 네비게이션 바 업데이트
function updateNavigationBar(step) {
    document.querySelectorAll('.nav-step').forEach((navStep, index) => {
        const stepNum = index + 1;
        navStep.classList.remove('active', 'completed');
        
        if (stepNum < step) {
            navStep.classList.add('completed');
        } else if (stepNum === step) {
            navStep.classList.add('active');
        }
    });
}

// 네비게이션 버튼 업데이트
function updateNavigationButtons(step) {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const startBtn = document.getElementById('startBattleBtn');
    
    prevBtn.disabled = step === 1;
    
    if (step === 4) {
        nextBtn.classList.add('hidden');
        startBtn.classList.remove('hidden');
    } else {
        nextBtn.classList.remove('hidden');
        startBtn.classList.add('hidden');
    }
    
    // 다음 버튼 활성화 확인
    nextBtn.disabled = !canProceedToNextStep(step);
}

// 다음 단계로 진행 가능한지 확인
function canProceedToNextStep(step) {
    switch(step) {
        case 1:
            return selectedMapSize !== null;
        case 2:
            const limits = MAP_LIMITS[selectedMapSize];
            const currentPower = selectedShips.reduce((sum, shipId) => {
                const ship = SHIP_DATABASE[shipId];
                return sum + (ship ? ship.power : 0);
            }, 0);
            return selectedShips.length === limits.shipCount && 
                   currentPower <= limits.maxPower;
        case 3:
            return placedShips.length === selectedShips.length;
        default:
            return true;
    }
}

// 단계별 데이터 로드
function loadStepData(step) {
    switch(step) {
        case 1:
            renderMapSelection();
            break;
        case 2:
            renderShipSelection();
            // 랜덤 조합 버튼 이벤트 설정
            const randomBtn = document.getElementById('randomShipBtn');
            if (randomBtn) {
                randomBtn.onclick = generateRandomShipCombination;
            }
            // 설명 보기 토글 버튼 설정
            const toggleBtn = document.getElementById('toggleDetailsBtn');
            if (toggleBtn) {
                toggleBtn.onclick = () => {
                    showAllShipDetails = !showAllShipDetails;
                    toggleBtn.classList.toggle('active', showAllShipDetails);
                    toggleBtn.textContent = showAllShipDetails ? '👁️ 설명 숨기기' : '👁️ 설명 보기';
                    renderShipSelection();
                };
                // 초기 라벨 상태
                toggleBtn.classList.toggle('active', showAllShipDetails);
                toggleBtn.textContent = showAllShipDetails ? '👁️ 설명 숨기기' : '👁️ 설명 보기';
            }
            break;
        case 3:
            renderShipPlacement();
            break;
        case 4:
            renderReadySummary();
            break;
    }
}

// 단계 1: 전장 선택 렌더링
function renderMapSelection() {
    const cards = document.querySelectorAll('.map-size-card');
    cards.forEach(card => {
        card.classList.remove('selected');
        if (selectedMapSize && parseInt(card.dataset.size) === selectedMapSize) {
            card.classList.add('selected');
        }
        
        card.addEventListener('click', () => {
            selectedMapSize = parseInt(card.dataset.size);
            cards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            
            // 선택 정보 표시
            const limits = MAP_LIMITS[selectedMapSize];
            const infoDiv = document.getElementById('selectedMapInfo');
            infoDiv.innerHTML = `
                <p><strong>선택된 전장:</strong> ${selectedMapSize}x${selectedMapSize}</p>
                <p>함선: ${limits.shipCount}척, 전력치 한도: ${limits.maxPower}</p>
            `;
            
            updateNavigationButtons(1);
        });
    });
    
    // 선택 정보 초기화
    if (selectedMapSize) {
        const infoDiv = document.getElementById('selectedMapInfo');
        const limits = MAP_LIMITS[selectedMapSize];
        infoDiv.innerHTML = `
            <p><strong>선택된 전장:</strong> ${selectedMapSize}x${selectedMapSize}</p>
            <p>함선: ${limits.shipCount}척, 전력치 한도: ${limits.maxPower}</p>
        `;
    }
}

// 랜덤 함선 조합 생성
function generateRandomShipCombination() {
    if (!selectedMapSize) {
        alert('먼저 전장 크기를 선택해주세요.');
        return;
    }
    
    const limits = MAP_LIMITS[selectedMapSize];
    if (!limits) return;
    
    // 모든 함선 가져오기
    const allShips = getAllShips();
    if (!allShips || allShips.length === 0) return;
    
    // 유형별로 함선 분류
    const shipsByType = {
        '공격형': [],
        '방어형': [],
        '기동형': [],
        '특수형': []
    };
    
    allShips.forEach(ship => {
        if (ship && ship.type && shipsByType[ship.type]) {
            shipsByType[ship.type].push(ship);
        }
    });
    
    const selected = [];
    let totalPower = 0;
    const types = ['공격형', '방어형', '기동형', '특수형'];
    const availableTypes = types.filter(type => shipsByType[type].length > 0);
    
    // 최소 2가지 유형 이상 보장
    if (availableTypes.length < 2) {
        alert('사용 가능한 유형이 부족합니다.');
        return;
    }
    
    // 선택된 유형별 함선 수 추적
    const selectedByType = {
        '공격형': 0,
        '방어형': 0,
        '기동형': 0,
        '특수형': 0
    };
    
    // 1단계: 최소 2가지 유형에서 각각 1개씩 선택 (가능한 경우)
    const shuffledTypes = [...availableTypes].sort(() => Math.random() - 0.5);
    const minTypesToSelect = Math.min(2, availableTypes.length, limits.shipCount);
    
    for (let i = 0; i < minTypesToSelect; i++) {
        if (selected.length >= limits.shipCount) break;
        
        const type = shuffledTypes[i];
        const typeShips = shipsByType[type].filter(s => 
            totalPower + s.power <= limits.maxPower
        );
        
        if (typeShips.length > 0) {
            typeShips.sort((a, b) => a.power - b.power);
            const randomIndex = Math.floor(Math.random() * Math.min(3, typeShips.length));
            const selectedShip = typeShips[randomIndex];
            
            selected.push(selectedShip.id);
            selectedByType[type]++;
            totalPower += selectedShip.power;
        }
    }
    
    // 2단계: 남은 슬롯을 유형별로 균등하게 분배
    const remainingSlots = limits.shipCount - selected.length;
    const remainingPower = limits.maxPower - totalPower;
    
    if (remainingSlots > 0 && remainingPower > 0) {
        // 각 유형별로 선택 가능한 함선 필터링
        const availableByType = {};
        types.forEach(type => {
            availableByType[type] = shipsByType[type].filter(ship =>
                ship &&
                !selected.includes(ship.id) &&
                ship.power <= remainingPower
            ).sort((a, b) => a.power - b.power);
        });
        
        // 라운드 로빈 방식으로 각 유형에서 균등하게 선택
        let attempts = 0;
        const maxAttempts = remainingSlots * 10; // 충분한 시도 횟수
        
        while (selected.length < limits.shipCount && remainingPower > 0 && attempts < maxAttempts) {
            attempts++;
            
            // 유형별 선택 비율 계산 (균등하게 분배)
            const totalSelected = selected.length;
            const targetRatio = 1 / availableTypes.length;
            
            // 각 유형에서 선택할 확률 계산 (현재 비율이 낮은 유형 우선)
            const typeWeights = availableTypes.map(type => {
                const currentRatio = selectedByType[type] / Math.max(totalSelected, 1);
                const weight = targetRatio - currentRatio; // 목표 비율과의 차이
                return { type, weight: Math.max(0, weight), count: availableByType[type].length };
            }).filter(t => t.count > 0 && t.weight > 0);
            
            if (typeWeights.length === 0) break;
            
            // 가중치 기반 랜덤 선택
            const totalWeight = typeWeights.reduce((sum, t) => sum + t.weight, 0);
            let random = Math.random() * totalWeight;
            
            let selectedType = null;
            for (const typeWeight of typeWeights) {
                random -= typeWeight.weight;
                if (random <= 0) {
                    selectedType = typeWeight.type;
                    break;
                }
            }
            
            if (!selectedType) selectedType = typeWeights[0].type;
            
            // 해당 유형에서 함선 선택
            const candidates = availableByType[selectedType].filter(ship =>
                totalPower + ship.power <= limits.maxPower
            );
            
            if (candidates.length > 0) {
                // 랜덤 선택 (전력치가 낮은 함선을 약간 선호)
                const weight = Math.random();
                const index = weight < 0.6 ? 
                    Math.floor(Math.random() * Math.min(5, candidates.length)) :
                    Math.floor(Math.random() * candidates.length);
                
                const selectedShip = candidates[index];
                if (selectedShip && !selected.includes(selectedShip.id)) {
                    selected.push(selectedShip.id);
                    selectedByType[selectedType]++;
                    totalPower += selectedShip.power;
                }
            }
        }
    }
    
    // 3단계: 전력치를 최대한 활용하기 위해 함선 교체 시도
    const finalRemainingPower = limits.maxPower - totalPower;
    if (finalRemainingPower > 0 && selected.length <= limits.shipCount) {
        const currentShipIds = [...selected];
        for (const shipId of currentShipIds) {
            const currentShip = SHIP_DATABASE[shipId];
            if (!currentShip) continue;
            
            const availableUpgrades = allShips.filter(ship =>
                ship &&
                !selected.includes(ship.id) &&
                ship.power > currentShip.power &&
                totalPower - currentShip.power + ship.power <= limits.maxPower
            );
            
            if (availableUpgrades.length > 0) {
                const upgrade = availableUpgrades[Math.floor(Math.random() * availableUpgrades.length)];
                const index = selected.indexOf(shipId);
                if (index >= 0) {
                    selected[index] = upgrade.id;
                    totalPower = totalPower - currentShip.power + upgrade.power;
                }
            }
        }
    }
    
    // 선택된 함선 설정
    selectedShips = selected;
    renderShipSelection();
    updateNavigationButtons(2);
}

// 단계 2: 함선 선택 렌더링
function renderShipSelection() {
    if (!selectedMapSize) {
        console.warn('전장 크기가 선택되지 않았습니다.');
        return;
    }
    
    const limits = MAP_LIMITS[selectedMapSize];
    if (!limits) {
        console.error('맵 크기에 대한 제한 정보를 찾을 수 없습니다:', selectedMapSize);
        return;
    }
    
    const container = document.getElementById('availableShipsList');
    if (!container) {
        console.error('함선 목록 컨테이너를 찾을 수 없습니다.');
        return;
    }
    
    container.innerHTML = '';
    
    // 함선 데이터 가져오기
    let allShips = [];
    try {
        // SHIP_DATABASE 직접 확인
        if (typeof SHIP_DATABASE === 'undefined') {
            console.error('SHIP_DATABASE가 정의되지 않았습니다. ships.js가 로드되었는지 확인해주세요.');
            container.innerHTML = '<p class="empty-message" style="color: red; padding: 20px; font-size: 1.2em;">SHIP_DATABASE를 찾을 수 없습니다. ships.js가 올바르게 로드되었는지 확인해주세요.</p>';
            return;
        }
        
        // getAllShips 함수 확인
        if (typeof getAllShips === 'undefined') {
            console.error('getAllShips 함수가 정의되지 않았습니다.');
            // 직접 SHIP_DATABASE에서 가져오기
            allShips = Object.values(SHIP_DATABASE);
            console.log('SHIP_DATABASE에서 직접 가져옴:', allShips.length);
        } else {
            allShips = getAllShips();
        }
        
        console.log('함선 데이터 로드 성공:', {
            함선수: allShips.length,
            함선목록: allShips.map(s => s ? s.name : 'undefined'),
            SHIP_DATABASE_키: Object.keys(SHIP_DATABASE || {})
        });
    } catch (error) {
        console.error('함선 데이터를 가져오는 중 오류 발생:', error);
        console.error('스택:', error.stack);
        container.innerHTML = `
            <div class="empty-message" style="color: red; padding: 20px; font-size: 1.2em;">
                <p>함선 데이터를 불러올 수 없습니다.</p>
                <p>오류: ${error.message}</p>
                <p>콘솔을 확인해주세요.</p>
            </div>
        `;
        return;
    }
    
    if (!allShips || allShips.length === 0) {
        console.error('함선 데이터가 비어있습니다.');
        console.error('SHIP_DATABASE:', typeof SHIP_DATABASE, Object.keys(SHIP_DATABASE || {}));
        container.innerHTML = `
            <div class="empty-message" style="color: red; padding: 20px; font-size: 1.2em;">
                <p>사용 가능한 함선이 없습니다.</p>
                <p>ships.js의 SHIP_DATABASE를 확인해주세요.</p>
                <p>SHIP_DATABASE 키: ${Object.keys(SHIP_DATABASE || {}).join(', ')}</p>
            </div>
        `;
        return;
    }
    
    // 테스트: 첫 번째 함선 정보 표시
    console.log('첫 번째 함선 샘플:', allShips[0]);
    
    const currentPower = selectedShips.reduce((sum, shipId) => {
        const ship = SHIP_DATABASE[shipId];
        return sum + (ship ? ship.power : 0);
    }, 0);
    
    // 상단 전력치 정보 업데이트만 유지
    document.getElementById('maxPowerTop').textContent = limits.maxPower;
    document.getElementById('currentPowerTop').textContent = currentPower;
    document.getElementById('maxShipsTop').textContent = limits.shipCount;
    document.getElementById('selectedShipsCountTop').textContent = selectedShips.length;
    
    // 전력치 바 업데이트 (상단만)
    const powerPercent = (currentPower / limits.maxPower) * 100;
    document.getElementById('powerBarFillTop').style.width = `${Math.min(powerPercent, 100)}%`;
    
    // 상단 선택된 함선 표시 업데이트
    renderSelectedShipsTopBar();
    
    // 함선을 타입별로 정렬하여 표시
    const validShips = [...allShips].filter(s => {
        if (!s) {
            console.warn('null 또는 undefined 함선 데이터 발견');
            return false;
        }
        if (!s.id) {
            console.warn('id가 없는 함선 데이터:', s);
            return false;
        }
        return true;
    });
    
    console.log('유효한 함선 수:', validShips.length, '전체:', allShips.length);
    console.log('유효한 함선 목록:', validShips.map(s => s.name));
    
    // 전력치별로 그룹화
    const shipsByPower = {};
    validShips.forEach(ship => {
        const power = ship.power || 0;
        if (!shipsByPower[power]) {
            shipsByPower[power] = [];
        }
        shipsByPower[power].push(ship);
    });
    
    // 각 전력치 그룹 내에서 타입별로 정렬
    Object.keys(shipsByPower).forEach(power => {
        shipsByPower[power].sort((a, b) => {
            const typeOrder = { '공격형': 1, '방어형': 2, '기동형': 3, '특수형': 4 };
            const typeDiff = (typeOrder[a.type] || 5) - (typeOrder[b.type] || 5);
            if (typeDiff !== 0) return typeDiff;
            return a.name.localeCompare(b.name, 'ko');
        });
    });
    
    // 유형별 필터 버튼 이벤트 설정
    const typeFilterButtons = document.querySelectorAll('.type-filter-btn');
    
    // 기존 이벤트 리스너 제거 후 재등록 (중복 방지)
    typeFilterButtons.forEach(btn => {
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
    });
    
    // 새로 생성된 버튼들에 이벤트 리스너 등록
    document.querySelectorAll('.type-filter-btn').forEach(btn => {
        // 현재 선택된 필터에 맞게 active 클래스 설정
        if (btn.dataset.type === selectedTypeFilter) {
            btn.classList.add('active');
        }
        
        btn.addEventListener('click', () => {
            document.querySelectorAll('.type-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedTypeFilter = btn.dataset.type;
            renderShipSelection();
        });
    });
    
    // 선택된 필터에 맞는 함선만 필터링 (유형만)
    let filteredShips = [];
    
    if (selectedTypeFilter === 'all') {
        filteredShips = validShips;
    } else {
        filteredShips = validShips.filter(ship => ship.type === selectedTypeFilter);
    }
    
    const sortedShips = filteredShips.sort((a, b) => {
        // 전력치 순으로 먼저 정렬
        if (a.power !== b.power) return a.power - b.power;
        // 타입별 정렬 (공격형 > 방어형 > 기동형 > 특수형)
        const typeOrder = { '공격형': 1, '방어형': 2, '기동형': 3, '특수형': 4 };
        const typeDiff = (typeOrder[a.type] || 5) - (typeOrder[b.type] || 5);
        if (typeDiff !== 0) return typeDiff;
        return a.name.localeCompare(b.name, 'ko');
    });
    
    console.log('정렬된 함선 수:', sortedShips.length);
    if (sortedShips.length > 0) {
        console.log('첫 번째 함선:', sortedShips[0].name, sortedShips[0].id);
    }
    
    // 컨테이너 스타일 설정
    container.style.minHeight = '200px';
    container.style.display = 'grid'; // 강제로 grid 표시
    container.style.visibility = 'visible';
    container.style.opacity = '1';
    
    if (sortedShips.length === 0) {
        console.error('정렬된 함선이 없습니다.');
        console.error('allShips:', allShips.length);
        console.error('필터 전:', [...allShips].map(s => ({ id: s?.id, name: s?.name })));
        
        // 필터링 문제 확인
        const unfiltered = [...allShips];
        const filtered = unfiltered.filter(s => s && s.id);
        console.error('필터 후:', filtered.length, filtered.map(s => ({ id: s.id, name: s.name })));
        
        container.innerHTML = `
            <div style="grid-column: 1 / -1; padding: 20px; background: #ffebee; border: 2px solid #f44336; border-radius: 10px;">
                <h3 style="color: #c62828; margin-bottom: 10px;">⚠️ 함선 데이터 문제</h3>
                <p style="color: #c62828;"><strong>유효한 함선 데이터가 없습니다.</strong></p>
                <p>전체 함선 수: ${allShips.length}</p>
                <p>유효한 함선 수: ${filtered.length}</p>
                <p>SHIP_DATABASE 키: ${Object.keys(SHIP_DATABASE || {}).slice(0, 10).join(', ')}...</p>
                <p>콘솔을 확인해주세요.</p>
            </div>
        `;
        return;
    }
    
    // 전력치별 섹션으로 그룹화하여 렌더링
    const powerGroups = {};
    sortedShips.forEach(ship => {
        const power = ship.power || 0;
        if (!powerGroups[power]) {
            powerGroups[power] = [];
        }
        powerGroups[power].push(ship);
    });
    
    // 전력치 순서대로 섹션 렌더링
    const powerOrder = Object.keys(powerGroups).map(p => parseInt(p)).sort((a, b) => a - b);
    
    powerOrder.forEach(power => {
        // 전력치 섹션 헤더
        const sectionHeader = document.createElement('div');
        sectionHeader.className = 'power-section-header';
        sectionHeader.style.gridColumn = '1 / -1';
        sectionHeader.innerHTML = `<h4 class="power-section-title">⚡ 전력치 ${power}</h4>`;
        container.appendChild(sectionHeader);
        
        // 해당 전력치의 함선들 렌더링
        powerGroups[power].forEach((shipData, index) => {
            console.log(`함선 렌더링 시작: ${shipData.name} (${index + 1}/${powerGroups[power].length})`);
            
            const isSelected = selectedShips.includes(shipData.id);
            const canAfford = currentPower + shipData.power <= limits.maxPower;
            const canSelectMore = selectedShips.length < limits.shipCount;
            const canSelect = canAfford && canSelectMore && !isSelected;
            
            // 특수 형태 표시
            let shapeInfo = '';
            if (shipData.shape === 'cross') {
                shapeInfo = '<span class="shape-badge">십자형</span>';
            } else if (shipData.shape === 'u') {
                shapeInfo = '<span class="shape-badge">ㄷ형</span>';
            }
            
            // 크기 표시 (특수 형태 처리)
            let sizeDisplay = `${shipData.size.width}x${shipData.size.height}`;
            if (shipData.shape === 'cross') {
                sizeDisplay = '십자형 (5칸)';
            } else if (shipData.shape === 'u') {
                sizeDisplay = 'ㄷ형 (5칸)';
            }
            
            // 타입별 클래스 추가
            const typeClass = `type-${shipData.type}`;
            const shipCard = document.createElement('div');
            shipCard.className = `ship-card collapsed ${typeClass} ${isSelected ? 'selected' : ''} ${!canSelect && !isSelected ? 'disabled' : ''}`;
            shipCard.dataset.shipId = shipData.id;
            
            // 능력 이름 표시용
            const abilityName = shipData.ability ? shipData.ability.name : '없음';
            
            shipCard.innerHTML = `
                <div class="ship-card-header">
                    <div class="ship-header-main">
                        <h4 class="ship-name">${shipData.name}</h4>
                        <div class="ship-header-badges">
                            <span class="ship-type">${shipData.type}</span>
                            ${shapeInfo}
                            <span class="ability-badge">${abilityName}</span>
                        </div>
                    </div>
                    <div class="ship-header-actions">
                        ${isSelected ? '<span class="selected-indicator">✓</span>' : ''}
                    </div>
                </div>
                <div class="ship-card-details" style="display: ${showAllShipDetails ? 'block' : 'none'};">
                    <div class="ship-card-info">
                        <div class="info-row">
                            <span class="info-label">크기:</span>
                            <span class="info-value">${sizeDisplay}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">체력:</span>
                            <span class="info-value">${shipData.hp}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">전력치:</span>
                            <span class="info-value power-value">${shipData.power}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">공격력:</span>
                            <span class="info-value">${shipData.attack && shipData.attack.damage ? shipData.attack.damage : '0'}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">기동력:</span>
                            <span class="info-value">${shipData.canMove ? (shipData.canRotate ? '이동/회전' : '이동') : '없음'}</span>
                        </div>
                        <div class="ability-row">
                            <span class="info-label">능력:</span>
                            <span class="info-value ability-name">${abilityName}</span>
                        </div>
                        ${shipData.ability && shipData.ability.description ? `<div class="ability-description">${shipData.ability.description}</div>` : ''}
                    </div>
                    ${!canSelect && !isSelected ? `
                        <div class="disabled-reason">
                            ${!canAfford ? `전력치 부족 (${currentPower + shipData.power}/${limits.maxPower})` : ''}
                            ${!canSelectMore ? `함선 수 제한 (${selectedShips.length}/${limits.shipCount})` : ''}
                        </div>
                    ` : ''}
                </div>
            `;
        
            // 카드 클릭으로 선택/해제 처리
            shipCard.addEventListener('click', () => {
                if (isSelected) {
                    selectedShips = selectedShips.filter(id => id !== shipData.id);
                    console.log(`함선 선택 해제: ${shipData.name}`);
                } else if (canSelect) {
                    selectedShips.push(shipData.id);
                    console.log(`함선 선택: ${shipData.name} (ID: ${shipData.id}, 전력치: ${shipData.power})`);
                } else {
                    return;
                }
                renderShipSelection();
                updateNavigationButtons(2);
            });

            // 카드 전체가 선택 트리거이므로 포인터 커서 표시
            shipCard.style.cursor = 'pointer';
            
            try {
                container.appendChild(shipCard);
                console.log(`함선 카드 추가 성공: ${shipData.name}`);
            } catch (error) {
                console.error(`함선 카드 추가 실패 (${shipData.name}):`, error);
            }
        });
    });
    
    console.log('모든 함선 렌더링 완료. 컨테이너 자식 수:', container.children.length);
    
    // 렌더링 후 확인
    if (container.children.length === 0) {
        console.error('함선 카드가 렌더링되지 않음');
        console.error('컨테이너:', container);
        console.error('정렬된 함선 수:', sortedShips.length);
        console.error('SHIP_DATABASE 키:', Object.keys(SHIP_DATABASE || {}));
        
        // 에러 메시지 표시
        const errorMsg = document.createElement('div');
        errorMsg.style.gridColumn = '1 / -1';
        errorMsg.style.padding = '20px';
        errorMsg.style.background = '#ffebee';
        errorMsg.style.border = '2px solid #f44336';
        errorMsg.style.borderRadius = '10px';
        errorMsg.innerHTML = `
            <h3 style="color: #c62828; margin-bottom: 10px;">⚠️ 함선 데이터 로드 문제</h3>
            <p style="color: #c62828;"><strong>함선 카드가 렌더링되지 않았습니다.</strong></p>
            <p>정렬된 함선 수: ${sortedShips.length}</p>
            <p>SHIP_DATABASE 키: ${Object.keys(SHIP_DATABASE || {}).slice(0, 10).join(', ')}</p>
            <p>콘솔을 확인해주세요.</p>
        `;
        container.appendChild(errorMsg);
    } else {
        console.log('✅ 함선 카드 렌더링 성공! 총', container.children.length, '개');
    }
}

// 상단 선택된 함선 표시 렌더링
function renderSelectedShipsTopBar() {
    const container = document.getElementById('selectedShipsTopContainer');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (selectedShips.length === 0) {
        container.innerHTML = '<p class="empty-message">함선을 선택해주세요</p>';
        return;
    }
    
    selectedShips.forEach(shipId => {
        const shipData = SHIP_DATABASE[shipId];
        if (!shipData) return;
        
        // 타입별 클래스 추가
        const typeClass = `type-${shipData.type}`;
        const item = document.createElement('div');
        item.className = `selected-ship-top-item ${typeClass}`;
        item.innerHTML = `
            <div class="ship-top-info">
                <strong>${shipData.name}</strong>
                <span class="ship-type-badge">${shipData.type}</span>
            </div>
            <div class="ship-top-details">
                <span>크기: ${shipData.size.width}x${shipData.size.height}</span>
                <span>체력: ${shipData.hp}</span>
                <span class="ship-power">전력치: ${shipData.power}</span>
            </div>
            <button class="remove-ship-top-btn" data-ship-id="${shipId}" title="제거">×</button>
        `;
        
        item.querySelector('.remove-ship-top-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            selectedShips = selectedShips.filter(id => id !== shipId);
            renderShipSelection();
            updateNavigationButtons(2);
        });
        
        container.appendChild(item);
    });
}

// 단계 3: 함선 배치 렌더링
function renderShipPlacement() {
    if (!selectedMapSize || selectedShips.length === 0) return;
    
    const limits = MAP_LIMITS[selectedMapSize];
    document.getElementById('maxShipsCount').textContent = limits.shipCount;
    document.getElementById('placedShipsCount').textContent = placedShips.length;
    
    // 배치할 함선 목록 렌더링
    const container = document.getElementById('placementShipsList');
    container.innerHTML = '';
    
    selectedShips.forEach(shipId => {
        const shipData = SHIP_DATABASE[shipId];
        if (!shipData) return;
        
        const isPlaced = placedShips.some(s => s.shipId === shipId);
        const item = document.createElement('div');
        item.className = `placement-ship-item ${isPlaced ? 'placed' : ''} ${selectedShipForPlacement === shipId ? 'selected' : ''}`;
        item.innerHTML = `
            <div class="placement-ship-info">
                <strong>${shipData.name}</strong>
                <span>${shipData.size.width}x${shipData.size.height}</span>
            </div>
            ${isPlaced ? '<span class="placed-badge">배치됨</span>' : '<span class="not-placed-badge">미배치</span>'}
        `;
        
        item.addEventListener('click', () => {
            if (!isPlaced) {
                selectedShipForPlacement = shipId;
                placementRotation = 0;
                document.querySelectorAll('.placement-ship-item').forEach(i => i.classList.remove('selected'));
                item.classList.add('selected');
                document.getElementById('rotateShipBtn').disabled = false;
            }
        });
        
        container.appendChild(item);
    });
    
    // 맵 렌더링
    renderPlacementMap();
}

// 배치 맵 렌더링
function renderPlacementMap() {
    const container = document.getElementById('placementMap');
    container.innerHTML = '';
    container.className = `battle-map size-${selectedMapSize}`;
    
    // 임시 맵 생성 (배치 확인용)
    const tempMap = new BattleMap(selectedMapSize, 1);
    
    // 배치된 함선 추가
    placedShips.forEach(placedShip => {
        const ship = createShip(placedShip.shipId, placedShip.x, placedShip.y, placedShip.rotation, 1);
        if (ship) {
            tempMap.placeShip(ship);
        }
    });
    
    // 좌표 헤더
    const headerRow = document.createElement('div');
    headerRow.className = 'map-header-row';
    const emptyHeader = document.createElement('div');
    emptyHeader.className = 'map-header';
    headerRow.appendChild(emptyHeader);
    for (let x = 0; x < selectedMapSize; x++) {
        const header = document.createElement('div');
        header.className = 'map-header';
        header.textContent = numberToColumn(x);
        headerRow.appendChild(header);
    }
    container.appendChild(headerRow);
    
    // 맵 그리드
    for (let y = 0; y < selectedMapSize; y++) {
        const row = document.createElement('div');
        row.className = 'map-row';
        
        const rowHeader = document.createElement('div');
        rowHeader.className = 'map-header';
        rowHeader.textContent = y + 1;
        row.appendChild(rowHeader);
        
        for (let x = 0; x < selectedMapSize; x++) {
            const cell = document.createElement('div');
            cell.className = 'map-cell';
            cell.dataset.x = x;
            cell.dataset.y = y;
            
            const ship = tempMap.getShipAt(x, y);
            if (ship) {
                cell.classList.add('ship-cell');
                cell.textContent = ship.name.charAt(0);
                cell.title = ship.name;
            }
            
            cell.addEventListener('click', () => handlePlacementClick(x, y));
            cell.addEventListener('mouseenter', () => handlePlacementHover(x, y));
            cell.addEventListener('mouseleave', () => clearPreview());
            
            row.appendChild(cell);
        }
        
        container.appendChild(row);
    }
}

// 함선 배치 가능 여부 확인
function canPlaceShipAt(x, y, shipId, rotation) {
    const shipData = SHIP_DATABASE[shipId];
    if (!shipData) return false;
    
    const tempMap = new BattleMap(selectedMapSize, 1);
    placedShips.forEach(placedShip => {
        const ship = createShip(placedShip.shipId, placedShip.x, placedShip.y, placedShip.rotation, 1);
        if (ship) tempMap.placeShip(ship);
    });
    
    const testShip = createShip(shipId, x, y, rotation, 1);
    return tempMap.canPlaceShip(testShip);
}

// 배치 클릭 처리
function handlePlacementClick(x, y) {
    if (!selectedShipForPlacement) return;
    
    const shipData = SHIP_DATABASE[selectedShipForPlacement];
    if (!shipData) return;
    
    // 함선 크기 계산 (회전 고려)
    const actualWidth = placementRotation === 0 ? shipData.size.width : shipData.size.height;
    const actualHeight = placementRotation === 0 ? shipData.size.height : shipData.size.width;
    
    // 특수 형태 처리
    let maxWidth = actualWidth;
    let maxHeight = actualHeight;
    if (shipData.shape === 'cross') {
        maxWidth = 3; // 십자형은 최대 3칸
        maxHeight = 3;
    } else if (shipData.shape === 'u') {
        maxWidth = 3;
        maxHeight = 3;
    }
    
    // 맵 경계를 벗어나면 맵 안으로 강제 이동
    let adjustedX = x;
    let adjustedY = y;
    
    // X 좌표 조정
    if (adjustedX < 0) {
        adjustedX = 0;
    } else if (adjustedX + maxWidth > selectedMapSize) {
        adjustedX = Math.max(0, selectedMapSize - maxWidth);
    }
    
    // Y 좌표 조정
    if (adjustedY < 0) {
        adjustedY = 0;
    } else if (adjustedY + maxHeight > selectedMapSize) {
        adjustedY = Math.max(0, selectedMapSize - maxHeight);
    }
    
    // 이미 배치된 함선인지 확인
    const existingIndex = placedShips.findIndex(s => s.shipId === selectedShipForPlacement);
    
    if (existingIndex >= 0) {
        // 재배치
        placedShips[existingIndex] = {
            shipId: selectedShipForPlacement,
            x: adjustedX,
            y: adjustedY,
            rotation: placementRotation
        };
    } else {
        // 새로 배치
        if (canPlaceShipAt(adjustedX, adjustedY, selectedShipForPlacement, placementRotation)) {
            placedShips.push({
                shipId: selectedShipForPlacement,
                x: adjustedX,
                y: adjustedY,
                rotation: placementRotation
            });
        } else {
            alert('해당 위치에 배치할 수 없습니다!');
            return;
        }
    }
    
    selectedShipForPlacement = null;
    document.getElementById('rotateShipBtn').disabled = true;
    renderShipPlacement();
    updateNavigationButtons(3);
}

// 배치 호버 처리 - 미리보기 표시
function handlePlacementHover(x, y) {
    if (!selectedShipForPlacement) return;
    
    // 기존 미리보기 제거
    clearPreview();
    
    const shipData = SHIP_DATABASE[selectedShipForPlacement];
    if (!shipData) return;
    
    // 함선 크기 계산 (회전 고려)
    const actualWidth = placementRotation === 0 ? shipData.size.width : shipData.size.height;
    const actualHeight = placementRotation === 0 ? shipData.size.height : shipData.size.width;
    
    // 특수 형태 처리
    let maxWidth = actualWidth;
    let maxHeight = actualHeight;
    if (shipData.shape === 'cross') {
        maxWidth = 3; // 십자형은 최대 3칸
        maxHeight = 3;
    } else if (shipData.shape === 'u') {
        maxWidth = 3;
        maxHeight = 3;
    }
    
    // 맵 경계를 벗어나면 맵 안으로 강제 이동
    let adjustedX = x;
    let adjustedY = y;
    
    // X 좌표 조정
    if (adjustedX < 0) {
        adjustedX = 0;
    } else if (adjustedX + maxWidth > selectedMapSize) {
        adjustedX = Math.max(0, selectedMapSize - maxWidth);
    }
    
    // Y 좌표 조정
    if (adjustedY < 0) {
        adjustedY = 0;
    } else if (adjustedY + maxHeight > selectedMapSize) {
        adjustedY = Math.max(0, selectedMapSize - maxHeight);
    }
    
    // 함선이 차지할 셀 계산 (조정된 좌표 사용)
    const testShip = createShip(selectedShipForPlacement, adjustedX, adjustedY, placementRotation, 1);
    if (!testShip) return;
    
    const cells = getShipCells(testShip, selectedMapSize);
    
    // 배치 가능 여부 확인
    const tempMap = new BattleMap(selectedMapSize, 1);
    placedShips.forEach(placedShip => {
        const ship = createShip(placedShip.shipId, placedShip.x, placedShip.y, placedShip.rotation, 1);
        if (ship) tempMap.placeShip(ship);
    });
    
    const canPlace = tempMap.canPlaceShip(testShip);
    
    // 미리보기 셀에 클래스 추가
    cells.forEach(cell => {
        // 맵 범위 내의 셀만 표시
        if (cell.x >= 0 && cell.x < selectedMapSize && cell.y >= 0 && cell.y < selectedMapSize) {
            const cellElement = document.querySelector(`.map-cell[data-x="${cell.x}"][data-y="${cell.y}"]`);
            if (cellElement) {
                // 이미 배치된 함선이 있는 셀은 제외
                if (!tempMap.getShipAt(cell.x, cell.y)) {
                    cellElement.classList.add('preview-cell');
                    if (canPlace) {
                        cellElement.classList.add('preview-valid');
                    } else {
                        cellElement.classList.add('preview-invalid');
                    }
                }
            }
        }
    });
}

// 미리보기 제거
function clearPreview() {
    document.querySelectorAll('.preview-cell').forEach(cell => {
        cell.classList.remove('preview-cell', 'preview-valid', 'preview-invalid');
    });
}

// 단계 4: 준비 완료 요약 렌더링
function renderReadySummary() {
    document.getElementById('summaryMapSize').textContent = `${selectedMapSize}x${selectedMapSize}`;
    
    const limits = MAP_LIMITS[selectedMapSize];
    const totalPower = selectedShips.reduce((sum, shipId) => {
        const ship = SHIP_DATABASE[shipId];
        return sum + (ship ? ship.power : 0);
    }, 0);
    document.getElementById('summaryPower').textContent = `${totalPower} / ${limits.maxPower}`;
    
    const shipsContainer = document.getElementById('summaryShips');
    shipsContainer.innerHTML = '';
    selectedShips.forEach(shipId => {
        const shipData = SHIP_DATABASE[shipId];
        if (shipData) {
            const item = document.createElement('div');
            item.className = 'summary-ship-item';
            item.textContent = `${shipData.name} (전력치: ${shipData.power})`;
            shipsContainer.appendChild(item);
        }
    });
}

// 이전 단계로 이동
function goToPreviousStep() {
    if (currentStep > 1) {
        currentStep--;
        showStep(currentStep);
    }
}

// 다음 단계로 이동
function goToNextStep() {
    if (canProceedToNextStep(currentStep)) {
        if (currentStep < 4) {
            currentStep++;
            showStep(currentStep);
        }
    }
}

// 게임 시작
function startBattle() {
    // 게임 상태 초기화
    gameState.init(selectedMapSize);
    
    // 플레이어 1 함선 배치
    placedShips.forEach(placedShip => {
        const ship = createShip(placedShip.shipId, placedShip.x, placedShip.y, placedShip.rotation, 1);
        if (ship) {
            gameState.player1Map.placeShip(ship);
        }
    });
    
    // 플레이어 2 함선 임시 배치 (AI나 다른 플레이어용)
    // TODO: 플레이어 2 배치 로직 추가
    
    // 게임 화면으로 전환
    gameState.phase = 'battle';
    gameState.currentPlayer = 1;
    gameState.turn = 1;
    updateGameScreen();
    showScreen('gameScreen');
}

// 초기화 함수
function initUI() {
    // 홈 화면 버튼
    document.getElementById('startGameBtn').addEventListener('click', () => {
        // 설정 초기화
        currentStep = 1;
        selectedMapSize = null;
        selectedShips = [];
        placedShips = [];
        selectedShipForPlacement = null;
        
        showScreen('setupScreen');
        showStep(1);
    });
    
    // 네비게이션 버튼
    document.getElementById('prevBtn').addEventListener('click', goToPreviousStep);
    document.getElementById('nextBtn').addEventListener('click', goToNextStep);
    document.getElementById('startBattleBtn').addEventListener('click', startBattle);
    document.getElementById('cancelBtn').addEventListener('click', () => {
        showScreen('menuScreen');
    });
    
    // 회전 버튼
    document.getElementById('rotateShipBtn').addEventListener('click', () => {
        if (selectedShipForPlacement) {
            placementRotation = placementRotation === 0 ? 1 : 0;
            renderShipPlacement();
        }
    });
    
    // 전체 초기화 버튼
    document.getElementById('clearAllBtn').addEventListener('click', () => {
        if (confirm('모든 배치를 초기화하시겠습니까?')) {
            placedShips = [];
            selectedShipForPlacement = null;
            renderShipPlacement();
            updateNavigationButtons(3);
        }
    });
    
    // 게임 오버 화면
    document.getElementById('restartBtn').addEventListener('click', () => {
        showScreen('menuScreen');
    });
    
    // 기존 게임 화면 초기화
    initActionButtons();
    
    // 홈 화면 표시
    showScreen('menuScreen');
}

// 기존 함수들 (게임 화면용)
function initActionButtons() {
    document.getElementById('moveBtn')?.addEventListener('click', () => {
        if (!gameState.selectedShip) return;
        gameState.selectedAction = 'move';
        document.getElementById('actionDetails').textContent = '나의 맵에서 함선을 클릭하여 이동하세요.';
        applyMapBlur('opponent'); // 상대 맵 블러
        showMoveRange(); // 기동 가능 범위 표시
    });
    
    document.getElementById('attackBtn')?.addEventListener('click', () => {
        if (!gameState.selectedShip) return;
        gameState.selectedAction = 'attack';
        document.getElementById('actionDetails').textContent = '적 맵에서 목표를 클릭하여 공격하세요.';
        applyMapBlur('own'); // 나의 맵 블러
        showAttackRange(); // 공격 가능 범위 표시
    });
    
    document.getElementById('abilityBtn')?.addEventListener('click', () => {
        if (!gameState.selectedShip) return;
        const ship = gameState.selectedShip;
        gameState.selectedAction = 'ability';
        document.getElementById('actionDetails').textContent = `${ship.ability.name}: ${ship.ability.description}`;
        // 특수능력은 함선에 따라 다르므로 일단 블러 처리 안 함 (나중에 개선)
        clearMapBlur();
        clearRangeIndicators();
    });
    
    document.getElementById('passBtn')?.addEventListener('click', () => {
        GameActions.pass();
        updateGameScreen();
    });
    
    document.getElementById('toggleLogBtn')?.addEventListener('click', () => {
        const log = document.getElementById('gameLog');
        log.classList.toggle('hidden');
    });
}

// 게임 화면 업데이트 (기존 함수 유지)
function updateGameScreen() {
    document.getElementById('currentTurnPlayer').textContent = `플레이어 ${gameState.currentPlayer}`;
    renderBattleMap(gameState.player1Map, 'player1Map', true);
    renderBattleMap(gameState.player2Map, 'player2Map', false);
    renderBattleShipSelection(); // 게임 화면용 함수 사용
    updateActionButtons();
    renderGameLog();
    
    // 행동 선택 후 범위 표시 업데이트 (맵 렌더링 후 실행)
    setTimeout(() => {
        if (gameState.selectedShip && gameState.selectedAction) {
            if (gameState.selectedAction === 'move') {
                applyMapBlur('opponent');
                showMoveRange();
            } else if (gameState.selectedAction === 'attack') {
                applyMapBlur('own');
                showAttackRange();
            }
        } else {
            clearMapBlur();
            clearRangeIndicators();
        }
    }, 100);
}

function renderBattleMap(map, containerId, isOwnMap) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = '';
    container.className = `battle-map size-${gameState.mapSize}`;
    
    const headerRow = document.createElement('div');
    headerRow.className = 'map-header-row';
    headerRow.appendChild(document.createElement('div'));
    for (let x = 0; x < gameState.mapSize; x++) {
        const header = document.createElement('div');
        header.className = 'map-header';
        header.textContent = numberToColumn(x);
        headerRow.appendChild(header);
    }
    container.appendChild(headerRow);
    
    for (let y = 0; y < gameState.mapSize; y++) {
        const row = document.createElement('div');
        row.className = 'map-row';
        
        const rowHeader = document.createElement('div');
        rowHeader.className = 'map-header';
        rowHeader.textContent = y + 1;
        row.appendChild(rowHeader);
        
        for (let x = 0; x < gameState.mapSize; x++) {
            const cell = document.createElement('div');
            cell.className = 'map-cell';
            cell.dataset.x = x;
            cell.dataset.y = y;
            
            const mapCell = map.getCell(x, y);
            const ship = mapCell ? mapCell.ship : null;
            
            if (ship && (isOwnMap || mapCell.revealed)) {
                cell.classList.add('ship-cell');
                cell.textContent = ship.name.charAt(0);
                cell.title = `${ship.name} (HP: ${ship.hp}/${ship.maxHp})`;
                
                if (ship.hp === 0) {
                    cell.classList.add('destroyed');
                }
            }
            
            if (mapCell && mapCell.hit) {
                cell.classList.add('hit');
            }
            
            if (isOwnMap && gameState.currentPlayer === map.playerId) {
                cell.addEventListener('click', () => handleBattleCellClick(x, y, isOwnMap));
            }
            
            row.appendChild(cell);
        }
        
        container.appendChild(row);
    }
    
    // 맵 렌더링 후 셀 크기를 동적으로 계산하여 정사각형 유지
    setTimeout(() => {
        adjustMapCellSize(container);
    }, 0);
}

// 맵 셀 크기를 컨테이너에 맞게 조정 (정사각형 유지)
function adjustMapCellSize(container) {
    const playerBoard = container.closest('.player-board');
    if (!playerBoard) return;
    
    // 컨테이너의 실제 사용 가능한 크기 계산
    const boardRect = playerBoard.getBoundingClientRect();
    const boardPadding = 10; // 패딩 고려
    const availableWidth = boardRect.width - boardPadding * 2;
    const availableHeight = boardRect.height - boardPadding * 2;
    
    // 맵 크기 (행/열 수 + 헤더)
    const mapSize = gameState.mapSize;
    const totalCells = mapSize + 1; // 맵 셀 + 헤더 1개
    
    // 가로/세로 중 더 작은 쪽에 맞춰 셀 크기 계산
    const cellWidth = availableWidth / totalCells;
    const cellHeight = availableHeight / totalCells;
    const cellSize = Math.min(cellWidth, cellHeight);
    
    // 모든 헤더와 셀에 동일한 크기 적용 (정사각형 유지)
    const headers = container.querySelectorAll('.map-header');
    const cells = container.querySelectorAll('.map-cell');
    
    headers.forEach(el => {
        el.style.width = `${cellSize}px`;
        el.style.height = `${cellSize}px`;
        el.style.minWidth = `${cellSize}px`;
        el.style.minHeight = `${cellSize}px`;
    });
    
    cells.forEach(el => {
        el.style.width = `${cellSize}px`;
        el.style.height = `${cellSize}px`;
        el.style.minWidth = `${cellSize}px`;
        el.style.minHeight = `${cellSize}px`;
    });
    
    // 맵 컨테이너 크기도 조정
    const totalMapSize = cellSize * totalCells;
    container.style.width = `${totalMapSize}px`;
    container.style.height = `${totalMapSize}px`;
}

// 게임 화면의 함선 선택 렌더링 (전투 중)
function renderBattleShipSelection() {
    const container = document.getElementById('shipSelection');
    if (!container) return;
    
    container.innerHTML = '';
    const map = gameState.getCurrentPlayerMap();
    const aliveShips = map.getAliveShips();
    
    if (aliveShips.length === 0) {
        container.innerHTML = '<p>사용 가능한 함선이 없습니다.</p>';
        return;
    }
    
    aliveShips.forEach(ship => {
        const shipBtn = document.createElement('button');
        shipBtn.className = 'ship-select-btn';
        if (gameState.selectedShip && gameState.selectedShip.id === ship.id) {
            shipBtn.classList.add('selected');
        }
        
        // 쿨타임 정보
        const cooldownInfo = [];
        if (ship.attackCooldown > 0) {
            cooldownInfo.push(`공격 쿨타임: ${ship.attackCooldown}턴`);
        }
        if (ship.ability && ship.ability.cooldown > 0) {
            cooldownInfo.push(`능력 쿨타임: ${ship.ability.cooldown}턴`);
        }
        
        shipBtn.innerHTML = `
            <div class="ship-name-battle">${ship.name}</div>
            <div class="ship-hp-info">체력: ${ship.hp}/${ship.maxHp}</div>
            ${cooldownInfo.length > 0 ? `<div class="cooldown-info">${cooldownInfo.join('<br>')}</div>` : '<div class="cooldown-info">준비 완료</div>'}
        `;
        
        shipBtn.addEventListener('click', () => {
            // 함선 선택 시 행동 선택지 활성화
            gameState.selectedShip = ship;
            gameState.selectedAction = null; // 행동 초기화
            updateActionButtons();
            clearMapBlur(); // 블러 제거
            clearRangeIndicators(); // 범위 표시 제거
            renderBattleShipSelection();
        });
        
        container.appendChild(shipBtn);
    });
}

function updateActionButtons() {
    const moveBtn = document.getElementById('moveBtn');
    const attackBtn = document.getElementById('attackBtn');
    const abilityBtn = document.getElementById('abilityBtn');
    
    if (!moveBtn || !attackBtn || !abilityBtn) return;
    
    if (!gameState.selectedShip) {
        moveBtn.disabled = true;
        attackBtn.disabled = true;
        abilityBtn.disabled = true;
        return;
    }
    
    const ship = gameState.selectedShip;
    moveBtn.disabled = !ship.canMove;
    attackBtn.disabled = !ship.attack || ship.attack.range === 0 || (ship.attackCooldown > 0);
    abilityBtn.disabled = !ship.ability || (ship.ability.cooldown > 0);
}

function handleBattleCellClick(x, y, isOwnMap) {
    if (!gameState.selectedShip || !gameState.selectedAction) return;
    
    const ship = gameState.selectedShip;
    
    if (isOwnMap) {
        if (gameState.selectedAction === 'move') {
            if (ship.position.x === x && ship.position.y === y && ship.canRotate) {
                GameActions.rotateShip(ship.id);
                clearMapBlur();
                clearRangeIndicators();
                gameState.selectedAction = null;
                gameState.selectedShip = null;
                updateGameScreen();
                endTurn();
            } else {
                let direction = null;
                const dx = x - ship.position.x;
                const dy = y - ship.position.y;
                
                if (Math.abs(dx) > Math.abs(dy)) {
                    direction = dx > 0 ? 'right' : 'left';
                } else {
                    direction = dy > 0 ? 'down' : 'up';
                }
                
                GameActions.moveShip(ship.id, direction);
                clearMapBlur();
                clearRangeIndicators();
                gameState.selectedAction = null;
                gameState.selectedShip = null;
                updateGameScreen();
                endTurn();
            }
        }
    } else {
        if (gameState.selectedAction === 'attack') {
            GameActions.attack(ship.id, x, y);
            clearMapBlur();
            clearRangeIndicators();
            gameState.selectedAction = null;
            gameState.selectedShip = null;
            updateGameScreen();
            endTurn();
        }
    }
}

// 맵 블러 처리
function applyMapBlur(whichMap) {
    clearMapBlur(); // 기존 블러 제거
    
    if (whichMap === 'own') {
        const ownMapSection = document.querySelector('.my-map-section');
        if (ownMapSection) {
            ownMapSection.classList.add('blurred');
        }
    } else if (whichMap === 'opponent') {
        const opponentMapSection = document.querySelector('.opponent-map-section');
        if (opponentMapSection) {
            opponentMapSection.classList.add('blurred');
        }
    }
}

function clearMapBlur() {
    document.querySelectorAll('.blurred').forEach(el => {
        el.classList.remove('blurred');
    });
}

// 기동 가능 범위 표시
function showMoveRange() {
    clearRangeIndicators();
    
    if (!gameState.selectedShip) return;
    
    const ship = gameState.selectedShip;
    const map = gameState.getCurrentPlayerMap();
    const container = document.getElementById('player1Map');
    if (!container) return;
    
    const shipX = ship.position.x;
    const shipY = ship.position.y;
    
    // 기동 가능한 범위 (상하좌우 1칸)
    const moveableCells = [
        { x: shipX, y: shipY - 1 }, // 위
        { x: shipX, y: shipY + 1 }, // 아래
        { x: shipX - 1, y: shipY }, // 왼쪽
        { x: shipX + 1, y: shipY }  // 오른쪽
    ];
    
    moveableCells.forEach(pos => {
        if (pos.x >= 0 && pos.x < gameState.mapSize && pos.y >= 0 && pos.y < gameState.mapSize) {
            const cell = container.querySelector(`[data-x="${pos.x}"][data-y="${pos.y}"]`);
            if (cell) {
                cell.classList.add('range-move');
            }
        }
    });
}

// 공격 가능 범위 표시
function showAttackRange() {
    clearRangeIndicators();
    
    if (!gameState.selectedShip) return;
    
    const ship = gameState.selectedShip;
    const container = document.getElementById('player2Map');
    if (!container || !ship.attack) return;
    
    const shipX = ship.position.x;
    const shipY = ship.position.y;
    const range = ship.attack.range || 999;
    
    // 공격 가능한 범위 계산
    const attackableCells = [];
    
    if (range >= 999) {
        // 전체 맵
        for (let y = 0; y < gameState.mapSize; y++) {
            for (let x = 0; x < gameState.mapSize; x++) {
                attackableCells.push({ x, y });
            }
        }
    } else {
        // 사거리 내의 모든 셀
        for (let y = 0; y < gameState.mapSize; y++) {
            for (let x = 0; x < gameState.mapSize; x++) {
                const distance = Math.abs(x - shipX) + Math.abs(y - shipY);
                if (distance <= range && distance > 0) {
                    attackableCells.push({ x, y });
                }
            }
        }
    }
    
    attackableCells.forEach(pos => {
        const cell = container.querySelector(`[data-x="${pos.x}"][data-y="${pos.y}"]`);
        if (cell) {
            cell.classList.add('range-attack');
        }
    });
}

function clearRangeIndicators() {
    document.querySelectorAll('.range-move, .range-attack').forEach(el => {
        el.classList.remove('range-move', 'range-attack');
    });
}

function renderGameLog() {
    const container = document.getElementById('logContent');
    if (!container) return;
    
    container.innerHTML = '';
    
    gameState.gameLog.slice(-20).forEach(log => {
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        logEntry.textContent = `[턴 ${log.turn}] 플레이어 ${log.player}: ${log.message}`;
        container.appendChild(logEntry);
    });
    
    container.scrollTop = container.scrollHeight;
}

function endTurn() {
    const gameOver = gameState.checkGameOver();
    if (gameOver.over) {
        endGame(gameOver.winner);
    } else {
        gameState.switchPlayer();
        updateGameScreen();
    }
}

function endGame(winner) {
    gameState.phase = 'gameOver';
    document.getElementById('gameOverTitle').textContent = '게임 종료';
    document.getElementById('gameOverMessage').textContent = `플레이어 ${winner} 승리!`;
    showScreen('gameOverScreen');
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', initUI);