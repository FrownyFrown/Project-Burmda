// 게임 상태 관리
class GameState {
    constructor() {
        this.mapSize = 5;
        this.currentPlayer = 1; // 1 또는 2
        this.phase = 'menu'; // 'menu', 'placement', 'battle', 'gameOver'
        this.player1Map = null;
        this.player2Map = null;
        this.turn = 1;
        this.selectedShip = null;
        this.selectedAction = null;
        this.gameLog = [];
        this.specialEvents = {
            strongWind: false,
            fog: false
        };
        // 게임 내 특수 상태
        this.mines = []; // 수뢰 위치 {x, y, playerId}
        this.decoys = []; // 더미 상자 {x, y, playerId}
        this.empEffects = []; // EMP 효과 {x, y, turnsLeft, playerId}
        this.fakeHitReports = {}; // 교란선 효과 {playerId: turnsLeft}
    }
    
    init(mapSize) {
        this.mapSize = mapSize;
        this.player1Map = new BattleMap(mapSize, 1);
        this.player2Map = new BattleMap(mapSize, 2);
        this.currentPlayer = 1;
        this.turn = 1;
        this.selectedShip = null;
        this.selectedAction = null;
        this.gameLog = [];
        this.specialEvents = {
            strongWind: false,
            fog: false
        };
        this.mines = [];
        this.decoys = [];
        this.empEffects = [];
        this.fakeHitReports = {};
    }
    
    getCurrentPlayerMap() {
        return this.currentPlayer === 1 ? this.player1Map : this.player2Map;
    }
    
    getEnemyMap() {
        return this.currentPlayer === 1 ? this.player2Map : this.player1Map;
    }
    
    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
        if (this.currentPlayer === 1) {
            this.turn++;
            // 쿨타임 감소 및 효과 업데이트
            this.reduceCooldowns();
            this.updateSpecialEffects();
        }
        this.selectedShip = null;
        this.selectedAction = null;
    }
    
    addLog(message) {
        this.gameLog.push({
            turn: this.turn,
            player: this.currentPlayer,
            message: message,
            timestamp: Date.now()
        });
    }
    
    checkGameOver() {
        const player1Alive = this.player1Map.getAliveShips().length;
        const player2Alive = this.player2Map.getAliveShips().length;
        
        if (player1Alive === 0) {
            return { over: true, winner: 2 };
        }
        if (player2Alive === 0) {
            return { over: true, winner: 1 };
        }
        return { over: false };
    }
    
    // 쿨타임 계산: 남은 함선 수만큼 쿨타임 (턴 소모하지 않는 함선 제외)
    getCooldownForAction() {
        const currentMap = this.getCurrentPlayerMap();
        const aliveShips = currentMap.getAliveShips().filter(ship => {
            const shipData = SHIP_DATABASE[ship.shipId];
            return !shipData?.special?.noTurnConsumption;
        });
        return aliveShips.length > 1 ? aliveShips.length : 0;
    }
    
    // 쿨타임 적용
    applyCooldown(ship, actionType) {
        const cooldown = this.getCooldownForAction();
        if (actionType === 'attack' || actionType === 'ability') {
            if (actionType === 'attack') {
                ship.attackCooldown = cooldown;
            } else {
                ship.ability.cooldown = cooldown;
            }
        }
    }
    
    // 쿨타임 감소
    reduceCooldowns() {
        const currentMap = this.getCurrentPlayerMap();
        currentMap.getAllShips().forEach(ship => {
            if (ship.attackCooldown > 0) {
                ship.attackCooldown--;
            }
            if (ship.ability.cooldown > 0) {
                ship.ability.cooldown--;
            }
        });
    }
    
    // 특수 효과 업데이트
    updateSpecialEffects() {
        // EMP 효과 업데이트
        this.empEffects = this.empEffects.filter(effect => {
            effect.turnsLeft--;
            return effect.turnsLeft > 0;
        });
        
        // 교란선 효과 업데이트
        Object.keys(this.fakeHitReports).forEach(playerId => {
            this.fakeHitReports[playerId]--;
            if (this.fakeHitReports[playerId] <= 0) {
                delete this.fakeHitReports[playerId];
            }
        });
    }
}

// 전역 게임 상태
const gameState = new GameState();

// 게임 액션 처리
const GameActions = {
    // 기동 (이동)
    moveShip(shipId, direction) {
        const map = gameState.getCurrentPlayerMap();
        const ship = map.getAllShips().find(s => s.id === shipId);
        if (!ship || !ship.canMove) return false;
        
        // 간섭정 효과 확인
        if (checkMagneticInterference(ship)) {
            if (Math.random() < 0.5) {
                gameState.addLog(`${ship.name}이(가) 자기장 간섭으로 기동할 수 없습니다.`);
                return false;
            }
        }
        
        // 지휘선 특수 능력
        const shipData = SHIP_DATABASE[ship.shipId];
        if (shipData?.special?.doubleMovement) {
            if (!ship.special.movementCount) ship.special.movementCount = 0;
            if (ship.special.movementCount >= 2) {
                gameState.addLog(`${ship.name}은(는) 이미 2번 기동했습니다.`);
                return false;
            }
        }
        
        let newX = ship.position.x;
        let newY = ship.position.y;
        
        // 버뮤다호 공간왜곡 처리
        if (shipData?.special?.spaceWarp) {
            switch(direction) {
                case 'up': 
                    newY = (newY - 1 + gameState.mapSize) % gameState.mapSize; 
                    break;
                case 'down': 
                    newY = (newY + 1) % gameState.mapSize; 
                    break;
                case 'left': 
                    newX = (newX - 1 + gameState.mapSize) % gameState.mapSize; 
                    break;
                case 'right': 
                    newX = (newX + 1) % gameState.mapSize; 
                    break;
            }
        } else {
            // 일반 이동
            switch(direction) {
                case 'up': newY--; break;
                case 'down': newY++; break;
                case 'left': newX--; break;
                case 'right': newX++; break;
            }
        }
        
        // 래프트 국지기동 확인
        if (shipData?.special?.localMovement) {
            if (!ship.special.initialPosition) {
                ship.special.initialPosition = { x: ship.position.x, y: ship.position.y };
            }
            const dist = Math.abs(newX - ship.special.initialPosition.x) + 
                        Math.abs(newY - ship.special.initialPosition.y);
            if (dist > 1) {
                gameState.addLog(`${ship.name}은(는) 3x3 범위 내에서만 이동할 수 있습니다.`);
                return false;
            }
        }
        
        // 전술함 측면기동 확인
        if (shipData?.passive?.lateralMovement) {
            const dx = newX - ship.position.x;
            const dy = newY - ship.position.y;
            const shipWidth = ship.rotation === 0 ? ship.size.width : ship.size.height;
            if (shipWidth > 1 && Math.abs(dy) !== 0) {
                gameState.addLog(`${ship.name}은(는) 긴 쪽으로만 가로 이동할 수 있습니다.`);
                return false;
            }
        }
        
        // 수뢰 확인
        const mine = gameState.mines.find(m => m.x === newX && m.y === newY && m.playerId !== ship.playerId);
        if (mine) {
            ship.hp -= 1;
            if (ship.hp < 0) ship.hp = 0;
            gameState.addLog(`${ship.name}이(가) 수뢰를 밟았습니다! (피해: 1)`);
            gameState.mines = gameState.mines.filter(m => m !== mine);
            
            if (ship.hp === 0) {
                gameState.addLog(`${ship.name}이(가) 격침되었습니다!`);
            }
            return true;
        }
        
        if (map.moveShip(shipId, newX, newY)) {
            gameState.addLog(`${ship.name}이(가) ${direction} 방향으로 이동했습니다.`);
            
            // 지휘선 이동 횟수 증가
            if (shipData?.special?.doubleMovement) {
                ship.special.movementCount = (ship.special.movementCount || 0) + 1;
            }
            
            return true;
        }
        return false;
    },
    
    // 회전
    rotateShip(shipId) {
        const map = gameState.getCurrentPlayerMap();
        const ship = map.getAllShips().find(s => s.id === shipId);
        if (!ship || !ship.canRotate) return false;
        
        if (map.rotateShip(shipId)) {
            gameState.addLog(`${ship.name}이(가) 회전했습니다.`);
            return true;
        }
        return false;
    },
    
    // 공격
    attack(shipId, targetX, targetY, secondTarget = null) {
        const map = gameState.getCurrentPlayerMap();
        const enemyMap = gameState.getEnemyMap();
        const ship = map.getAllShips().find(s => s.id === shipId);
        
        if (!ship) return false;
        
        // 간섭정 효과 확인
        if (checkMagneticInterference(ship)) {
            if (Math.random() < 0.5) {
                gameState.addLog(`${ship.name}이(가) 자기장 간섭으로 공격할 수 없습니다.`);
                return false;
            }
        }
        
        const shipData = SHIP_DATABASE[ship.shipId];
        
        // 공격 불가능한 함선
        if (!shipData.attack || shipData.attack.range === 0) {
            gameState.addLog(`${ship.name}은(는) 공격할 수 없습니다.`);
            return false;
        }
        
        // 쿨타임 확인
        if (ship.attackCooldown > 0) {
            gameState.addLog(`${ship.name}의 공격이 아직 준비되지 않았습니다. (쿨타임: ${ship.attackCooldown})`);
            return false;
        }
        
        // 2턴 공격 처리 (궤도폭격함, 크라켄)
        if (shipData.attack.turns > 1) {
            return handleMultiTurnAttack(ship, targetX, targetY);
        }
        
        // 항공모함 속사포 (두 곳 동시 공격)
        if (shipData.attack.pattern === 'dual') {
            return handleDualAttack(ship, targetX, targetY, secondTarget);
        }
        
        // 일반 공격
        return handleNormalAttack(ship, targetX, targetY);
    },
    
    // 특수 능력 사용
    useAbility(shipId, targetX, targetY, extraData = null) {
        const map = gameState.getCurrentPlayerMap();
        const enemyMap = gameState.getEnemyMap();
        const ship = map.getAllShips().find(s => s.id === shipId);
        
        if (!ship || !ship.ability) return false;
        
        const shipData = SHIP_DATABASE[ship.shipId];
        
        // 쿨타임 확인
        if (ship.ability.cooldown > 0) {
            gameState.addLog(`${ship.name}의 능력이 아직 준비되지 않았습니다. (쿨타임: ${ship.ability.cooldown})`);
            return false;
        }
        
        // 특수 능력별 처리
        switch(ship.shipId) {
            case '잠수함':
                return placeMine(ship, targetX, targetY);
            case '군수지원함':
                return placeDecoy(ship, targetX, targetY);
            case '전자전함':
                return useEMP(ship, targetX, targetY);
            case '탐지선':
                return useRadar(ship);
            case '교란선':
                return useInfoJamming(ship);
            case '해적선':
                return usePlunder(ship, targetX, targetY);
            case '해상공업소':
                return useRepair(ship);
            default:
                gameState.addLog(`${ship.name}이(가) "${ship.ability.name}" 능력을 사용했습니다.`);
                gameState.applyCooldown(ship, 'ability');
                return true;
        }
    },
    
    // 패스
    pass() {
        gameState.addLog(`플레이어 ${gameState.currentPlayer}이(가) 턴을 넘겼습니다.`);
        gameState.switchPlayer();
        return true;
    }
};

// 일반 공격 처리
function handleNormalAttack(ship, targetX, targetY) {
    const map = gameState.getCurrentPlayerMap();
    const enemyMap = gameState.getEnemyMap();
    const shipData = SHIP_DATABASE[ship.shipId];
    
    // 해풍 효과 적용
    let actualTargetX = targetX;
    let actualTargetY = targetY;
    if (gameState.specialEvents.strongWind) {
        actualTargetY = Math.max(0, targetY - 1);
        gameState.addLog('해풍으로 인해 포격 위치가 변경되었습니다.');
    }
    
    // 공격 범위 확인
    const distance = Math.abs(actualTargetX - ship.position.x) + Math.abs(actualTargetY - ship.position.y);
    if (distance > ship.attack.range && ship.attack.range !== 999) {
        gameState.addLog(`공격 범위를 벗어났습니다. (범위: ${ship.attack.range})`);
        return false;
    }
    
    // 대공방어 확인
    if (checkAntiAirDefense(enemyMap, actualTargetX, actualTargetY, ship.position)) {
        gameState.addLog(`대공포에 의해 공격이 방어되었습니다.`);
        return false;
    }
    
    // 돌격정 공격증진 확인
    let damage = ship.attack.damage;
    if (shipData.passive?.enhancedDamage && ship.hp === 1) {
        damage = 2;
    }
    
    // 목표 위치의 함선 확인
    const targetShip = enemyMap.getShipAt(actualTargetX, actualTargetY);
    
    if (targetShip) {
        // 인양선 모선 효과 확인
        const protectingShip = checkMotherShipProtection(enemyMap, targetShip);
        if (protectingShip) {
            protectingShip.hp -= damage;
            if (protectingShip.hp < 0) protectingShip.hp = 0;
            gameState.addLog(`인양선이 ${targetShip.name}을(를) 보호하여 피해를 받았습니다! (피해: ${damage})`);
        } else {
            targetShip.hp -= damage;
            if (targetShip.hp < 0) targetShip.hp = 0;
            gameState.addLog(`${ship.name}이(가) ${targetShip.name}을(를) 공격했습니다! (피해: ${damage})`);
        }
        
        // 자폭선 확인
        if (targetShip.shipId === '자폭선') {
            triggerSelfDestruct(targetShip, actualTargetX, actualTargetY);
        }
        
        // 격침 확인
        const destroyedShip = protectingShip || targetShip;
        if (destroyedShip.hp === 0) {
            gameState.addLog(`${destroyedShip.name}이(가) 격침되었습니다!`);
            destroyedShip.occupiedCells.forEach(cell => {
                enemyMap.grid[cell.y][cell.x].ship = null;
            });
        }
    } else {
        // 교란선 효과 확인
        if (gameState.fakeHitReports[enemyMap.playerId]) {
            gameState.addLog(`공격이 명중했습니다! (교란선 효과)`);
        } else {
            gameState.addLog(`공격이 빗나갔습니다. (${formatCoordinate(actualTargetX, actualTargetY)})`);
        }
    }
    
    // 쿨타임 적용
    gameState.applyCooldown(ship, 'attack');
    
    // 해무 효과
    if (gameState.specialEvents.fog) {
        gameState.addLog('해무로 인해 공격 결과가 불분명합니다.');
    }
    
    return true;
}

// 두 곳 동시 공격 (항공모함)
function handleDualAttack(ship, targetX1, targetY1, targetX2, targetY2) {
    const success1 = handleNormalAttack(ship, targetX1, targetY1);
    if (targetX2 !== null && targetY2 !== null) {
        const success2 = handleNormalAttack(ship, targetX2, targetY2);
        return success1 || success2;
    }
    return success1;
}

// 다턴 공격 처리 (궤도폭격함, 크라켄)
function handleMultiTurnAttack(ship, targetX, targetY) {
    const shipData = SHIP_DATABASE[ship.shipId];
    
    if (!ship.special.attackState) {
        // 첫 턴: 좌표 지정
        ship.special.attackState = {
            targetX: targetX,
            targetY: targetY,
            turn: 1
        };
        gameState.addLog(`${ship.name}이(가) 공격 목표를 지정했습니다. (${formatCoordinate(targetX, targetY)})`);
        gameState.applyCooldown(ship, 'attack');
        return true;
    } else {
        // 두 번째 턴: 실제 공격
        if (ship.shipId === '크라켄') {
            return handleKrakenAttack(ship, ship.special.attackState.targetX, ship.special.attackState.targetY);
        } else if (ship.shipId === '궤도폭격함') {
            return handleOrbitalAttack(ship, ship.special.attackState.targetX, ship.special.attackState.targetY, targetX, targetY);
        }
        ship.special.attackState = null;
        return false;
    }
}

// 크라켄 공격
function handleKrakenAttack(ship, centerX, centerY) {
    const enemyMap = gameState.getEnemyMap();
    const targets = [
        { x: centerX, y: centerY },
        { x: centerX - 1, y: centerY },
        { x: centerX + 1, y: centerY },
        { x: centerX, y: centerY - 1 },
        { x: centerX, y: centerY + 1 }
    ];
    
    let totalDamage = 0;
    targets.forEach(target => {
        if (target.x >= 0 && target.x < gameState.mapSize && 
            target.y >= 0 && target.y < gameState.mapSize) {
            const targetShip = enemyMap.getShipAt(target.x, target.y);
            if (targetShip) {
                const damage = Math.min(2, targetShip.hp); // 최대 2 데미지
                targetShip.hp -= damage;
                if (targetShip.hp < 0) targetShip.hp = 0;
                totalDamage += damage;
                
                // 인양선 인접 확인
                const motherShip = checkMotherShipProtection(enemyMap, targetShip);
                if (motherShip && 
                    Math.abs(motherShip.position.x - target.x) <= 1 &&
                    Math.abs(motherShip.position.y - target.y) <= 1) {
                    motherShip.hp -= 4;
                    if (motherShip.hp < 0) motherShip.hp = 0;
                }
            }
        }
    });
    
    gameState.addLog(`크라켄이 5칸을 공격했습니다! (총 피해: ${totalDamage})`);
    ship.special.attackState = null;
    gameState.applyCooldown(ship, 'attack');
    return true;
}

// 궤도폭격함 공격
function handleOrbitalAttack(ship, centerX, centerY, directionX, directionY) {
    // 방향 계산 및 최대 4칸 공격
    const enemyMap = gameState.getEnemyMap();
    const dx = directionX - centerX;
    const dy = directionY - centerY;
    
    const targets = [];
    for (let i = 1; i <= 4; i++) {
        const x = centerX + dx * i;
        const y = centerY + dy * i;
        if (x >= 0 && x < gameState.mapSize && y >= 0 && y < gameState.mapSize) {
            targets.push({ x, y });
        }
    }
    
    targets.forEach(target => {
        const targetShip = enemyMap.getShipAt(target.x, target.y);
        if (targetShip) {
            targetShip.hp -= 1;
            if (targetShip.hp < 0) targetShip.hp = 0;
        }
    });
    
    gameState.addLog(`궤도폭격함이 ${targets.length}칸을 공격했습니다!`);
    ship.special.attackState = null;
    gameState.applyCooldown(ship, 'attack');
    return true;
}

// 수뢰 설치
function placeMine(ship, x, y) {
    const map = gameState.getCurrentPlayerMap();
    const enemyMap = gameState.getEnemyMap();
    
    // 이미 수뢰가 있는지 확인
    if (gameState.mines.find(m => m.x === x && m.y === y)) {
        gameState.addLog('해당 위치에 이미 수뢰가 있습니다.');
        return false;
    }
    
    // 적 맵에만 설치 가능
    if (x < 0 || x >= gameState.mapSize || y < 0 || y >= gameState.mapSize) {
        gameState.addLog('맵 범위를 벗어났습니다.');
        return false;
    }
    
    gameState.mines.push({ x, y, playerId: ship.playerId });
    gameState.addLog(`${ship.name}이(가) ${formatCoordinate(x, y)}에 수뢰를 설치했습니다.`);
    gameState.applyCooldown(ship, 'attack'); // 공격 대체
    return true;
}

// 더미 상자 설치
function placeDecoy(ship, x, y) {
    const map = gameState.getCurrentPlayerMap();
    
    // 더미 상자 개수 확인
    const decoyCount = gameState.decoys.filter(d => d.playerId === ship.playerId).length;
    if (decoyCount >= 2) {
        gameState.addLog('더미 상자는 최대 2개까지만 설치할 수 있습니다.');
        return false;
    }
    
    // 자신의 맵에만 설치
    if (x < 0 || x >= gameState.mapSize || y < 0 || y >= gameState.mapSize) {
        gameState.addLog('맵 범위를 벗어났습니다.');
        return false;
    }
    
    // 이미 함선이나 더미가 있는지 확인
    if (map.getShipAt(x, y) || gameState.decoys.find(d => d.x === x && d.y === y && d.playerId === ship.playerId)) {
        gameState.addLog('해당 위치에는 설치할 수 없습니다.');
        return false;
    }
    
    gameState.decoys.push({ x, y, playerId: ship.playerId });
    gameState.addLog(`${ship.name}이(가) ${formatCoordinate(x, y)}에 더미 상자를 설치했습니다.`);
    gameState.applyCooldown(ship, 'ability');
    return true;
}

// EMP 사용
function useEMP(ship, centerX, centerY) {
    const enemyMap = gameState.getEnemyMap();
    
    // 3x3 범위에 EMP 효과 적용
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const x = centerX + dx;
            const y = centerY + dy;
            if (x >= 0 && x < gameState.mapSize && y >= 0 && y < gameState.mapSize) {
                gameState.empEffects.push({
                    x, y,
                    turnsLeft: 3,
                    playerId: enemyMap.playerId
                });
            }
        }
    }
    
    gameState.addLog(`${ship.name}이(가) EMP 펄스를 발동했습니다.`);
    gameState.applyCooldown(ship, 'ability');
    return true;
}

// 레이더 사용
function useRadar(ship) {
    const enemyMap = gameState.getEnemyMap();
    const detected = [];
    
    // 행과 열 탐지
    for (let i = 0; i < gameState.mapSize; i++) {
        // 행 탐지
        for (let x = 0; x < gameState.mapSize; x++) {
            const targetShip = enemyMap.getShipAt(x, ship.position.y);
            if (targetShip && !detected.find(d => d.id === targetShip.id)) {
                detected.push(targetShip);
            }
        }
        // 열 탐지
        for (let y = 0; y < gameState.mapSize; y++) {
            const targetShip = enemyMap.getShipAt(ship.position.x, y);
            if (targetShip && !detected.find(d => d.id === targetShip.id)) {
                detected.push(targetShip);
            }
        }
    }
    
    gameState.addLog(`탐지선이 ${detected.length}척의 함선을 탐지했습니다.`);
    gameState.applyCooldown(ship, 'ability');
    return true;
}

// 정보교란 사용
function useInfoJamming(ship) {
    const enemyMap = gameState.getEnemyMap();
    gameState.fakeHitReports[enemyMap.playerId] = 3;
    gameState.addLog(`${ship.name}이(가) 정보교란을 발동했습니다. 다음 3턴간 모든 공격이 피격 판정으로 알림됩니다.`);
    gameState.applyCooldown(ship, 'ability');
    return true;
}

// 강탈 사용
function usePlunder(ship, targetX, targetY) {
    const enemyMap = gameState.getEnemyMap();
    const targetShip = enemyMap.getShipAt(targetX, targetY);
    
    if (!targetShip) {
        ship.hp -= 1;
        if (ship.hp < 0) ship.hp = 0;
        gameState.addLog(`${ship.name}의 강탈이 실패했습니다. (체력 -1)`);
        gameState.applyCooldown(ship, 'ability');
        return false;
    }
    
    ship.hp = Math.min(ship.hp + 1, 5); // 최대 5
    targetShip.hp -= 1;
    if (targetShip.hp < 0) targetShip.hp = 0;
    gameState.addLog(`${ship.name}이(가) ${targetShip.name}을(를) 강탈했습니다! (자신 +1, 상대 -1)`);
    gameState.applyCooldown(ship, 'ability');
    return true;
}

// 함선수리 사용
function useRepair(ship) {
    const map = gameState.getCurrentPlayerMap();
    // ㄷ형태 들어간 부분에 접촉한 함선 찾기 (간단화)
    gameState.addLog(`${ship.name}이(가) 함선수리를 수행했습니다.`);
    gameState.applyCooldown(ship, 'ability');
    return true;
}

// 자기장 간섭 확인
function checkMagneticInterference(ship) {
    const enemyMap = gameState.getEnemyMap();
    const enemyShips = enemyMap.getAllShips();
    
    for (const enemyShip of enemyShips) {
        if (enemyShip.shipId === '간섭정') {
            const distance = Math.abs(enemyShip.position.x - ship.position.x) + 
                           Math.abs(enemyShip.position.y - ship.position.y);
            if (distance <= 1) {
                return true;
            }
        }
    }
    return false;
}

// 대공방어 확인
function checkAntiAirDefense(map, targetX, targetY, attackerPos) {
    const ships = map.getAllShips();
    
    for (const ship of ships) {
        if (ship.shipId === '대공방어함') {
            const shipCells = getShipCells(ship, gameState.mapSize);
            const isInRow = shipCells.some(cell => cell.y === targetY);
            const isInCol = shipCells.some(cell => cell.x === targetX);
            
            // 함선이 있는 칸은 제외
            const isShipCell = shipCells.some(cell => cell.x === targetX && cell.y === targetY);
            
            if ((isInRow || isInCol) && !isShipCell) {
                return true;
            }
        }
        
        // 해상요격기지 확인
        if (ship.shipId === '해상요격기지(인터셉터)') {
            const distX = Math.abs(targetX - ship.position.x);
            const distY = Math.abs(targetY - ship.position.y);
            // 4x4 가장자리 체크 (간단화)
            if ((distX === 2 || distY === 2) && distX <= 2 && distY <= 2) {
                return true;
            }
        }
    }
    
    return false;
}

// 모선 보호 확인
function checkMotherShipProtection(map, targetShip) {
    const ships = map.getAllShips();
    
    for (const ship of ships) {
        if (ship.shipId === '인양선') {
            // 접촉 확인 (인접)
            const dist = Math.abs(ship.position.x - targetShip.position.x) + 
                        Math.abs(ship.position.y - targetShip.position.y);
            if (dist <= 1) {
                return ship;
            }
        }
    }
    
    return null;
}

// 자폭선 폭발
function triggerSelfDestruct(ship, x, y) {
    const map = gameState.getCurrentPlayerMap();
    const enemyMap = gameState.getEnemyMap();
    
    // 양쪽 맵에 3x3 공격
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const targetX = x + dx;
            const targetY = y + dy;
            
            if (targetX >= 0 && targetX < gameState.mapSize && 
                targetY >= 0 && targetY < gameState.mapSize) {
                // 자신의 맵
                const ownShip = map.getShipAt(targetX, targetY);
                if (ownShip && ownShip.id !== ship.id) {
                    ownShip.hp -= 1;
                    if (ownShip.hp < 0) ownShip.hp = 0;
                }
                
                // 적 맵
                const enemyShip = enemyMap.getShipAt(targetX, targetY);
                if (enemyShip) {
                    enemyShip.hp -= 1;
                    if (enemyShip.hp < 0) enemyShip.hp = 0;
                }
            }
        }
    }
    
    gameState.addLog(`${ship.name}이(가) 자폭했습니다!`);
}

// 게임 플로우 관리
function startGame(mapSize) {
    gameState.init(mapSize);
    gameState.phase = 'placement';
}

function startBattle() {
    gameState.phase = 'battle';
    gameState.currentPlayer = 1;
    gameState.turn = 1;
    updateGameScreen();
    showScreen('gameScreen');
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