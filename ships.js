// 함선 데이터베이스 (CSV 기반)
const SHIP_DATABASE = {
    // 공격형 함선
    '항공모함': {
        id: '항공모함',
        name: '항공모함',
        size: { width: 3, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 4,
        canMove: true,
        canRotate: true,
        type: '공격형',
        attack: {
            range: 999, // 맵 전체
            damage: 1,
            pattern: 'dual', // 두 곳 동시 공격
            special: '속사포'
        },
        ability: {
            name: '속사포',
            description: '한 턴에 동시에 두 곳을 포격',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            hitResultHidden: true // 피격 결과 좌표 특정 불가
        }
    },
    
    '돌격정': {
        id: '돌격정',
        name: '돌격정',
        size: { width: 2, height: 1 },
        hp: 2,
        maxHp: 2,
        power: 3,
        canMove: true,
        canRotate: false,
        type: '공격형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '공격증진',
            description: '체력이 1이 되면 한 포격 당 공격력이 2가 됨',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        passive: {
            enhancedDamage: true // 체력 1일 때 데미지 2
        }
    },
    
    '궤도폭격함': {
        id: '궤도폭격함',
        name: '궤도폭격함',
        size: { width: 3, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 4,
        canMove: true,
        canRotate: true,
        type: '공격형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'orbital', // 궤도공격 (2턴 소모)
            turns: 2
        },
        ability: {
            name: '궤도공격',
            description: '2턴 소모. 첫 턴에 좌표 지정, 다음 턴에 방위 선택하여 최대 4칸 포격',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            multiTurnAttack: true,
            attackState: null // {targetX, targetY, direction}
        }
    },
    
    '잠수함': {
        id: '잠수함',
        name: '잠수함',
        size: { width: 3, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 4,
        canMove: true,
        canRotate: true,
        type: '공격형',
        attack: {
            range: 0,
            damage: 0,
            pattern: 'none'
        },
        ability: {
            name: '수뢰 설치',
            description: '한 칸에 수뢰 설치 (일반공격 대체). 상대가 해당 칸에 위치하거나 이동 시 피격',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            canPlaceMine: true
        }
    },
    
    '크라켄': {
        id: '크라켄',
        name: '크라켄',
        size: { width: 3, height: 3 }, // 십자형태 (5칸)
        hp: 5,
        maxHp: 5,
        power: 5,
        canMove: true,
        canRotate: false,
        type: '공격형',
        shape: 'cross', // 십자형태
        attack: {
            range: 999,
            damage: 1,
            pattern: 'kraken', // 수몰 (2턴 소모)
            turns: 2,
            maxDamage: 2 // 함선당 최대 2 데미지
        },
        ability: {
            name: '수몰 / 형변환',
            description: '수몰: 2턴 소모 공격. 형변환: 주변칸 사라지고 중심칸만 남음',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            multiTurnAttack: true,
            attackState: null,
            canTransform: true // 형변환 가능
        }
    },
    
    '자폭선': {
        id: '자폭선',
        name: '자폭선',
        size: { width: 1, height: 1 },
        hp: 1,
        maxHp: 1,
        power: 2,
        canMove: true,
        canRotate: false,
        type: '공격형',
        attack: {
            range: 0,
            damage: 0,
            pattern: 'none'
        },
        ability: {
            name: '대폭발',
            description: '피격 또는 능력 사용 시 자폭선 중심 3x3칸 공격 (양쪽 맵 모두)',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            selfDestruct: true,
            explodeOnHit: true
        }
    },
    
    // 방어형 함선
    '대공방어함': {
        id: '대공방어함',
        name: '대공방어함',
        size: { width: 3, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 3,
        canMove: true,
        canRotate: true,
        type: '방어형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '대공포',
            description: '함선의 긴쪽 행이나 열에 대한 피격을 방어',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        passive: {
            antiAirDefense: true // 긴쪽 행/열 방어
        }
    },
    
    '해상요격기지(인터셉터)': {
        id: '해상요격기지(인터셉터)',
        name: '해상요격기지',
        size: { width: 2, height: 2 },
        hp: 6,
        maxHp: 6,
        power: 3,
        canMove: false,
        canRotate: false,
        type: '방어형',
        attack: {
            range: 0,
            damage: 0,
            pattern: 'none'
        },
        ability: {
            name: '대공지대',
            description: '2x2 중심으로 4x4 가장자리(12칸) 포격 방어',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            noTurnConsumption: true, // 턴 소모 안함
            antiAirZone: true // 4x4 가장자리 방어
        }
    },
    
    '인양선': {
        id: '인양선',
        name: '인양선',
        size: { width: 3, height: 1 },
        hp: 5,
        maxHp: 5,
        power: 2,
        canMove: true,
        canRotate: true,
        type: '방어형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '모선',
            description: '접촉한 함선이 피격당할 경우 인양선의 체력이 대신 감소',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        passive: {
            damageAbsorption: true // 접촉한 함선 대신 피격
        }
    },
    
    '군수지원함': {
        id: '군수지원함',
        name: '군수지원함',
        size: { width: 3, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 2,
        canMove: true,
        canRotate: true,
        type: '방어형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '위장물자',
            description: '한 칸을 차지하는 더미 상자 설치 (최대 2개). 피격당하면 소멸',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            canPlaceDecoy: true,
            maxDecoys: 2
        }
    },
    
    // 기동형 함선
    '전술함': {
        id: '전술함',
        name: '전술함',
        size: { width: 2, height: 1 },
        hp: 2,
        maxHp: 2,
        power: 2,
        canMove: true,
        canRotate: false,
        type: '기동형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '측면기동',
            description: '배의 긴 쪽으로 한 칸씩 가로로 이동 가능',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        passive: {
            lateralMovement: true // 긴 쪽 가로 이동만
        }
    },
    
    '래프트(RAFT)': {
        id: '래프트(RAFT)',
        name: '래프트',
        size: { width: 1, height: 1 },
        hp: 2,
        maxHp: 2,
        power: 2,
        canMove: true,
        canRotate: false,
        type: '기동형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '국지기동',
            description: '처음 배치된 칸을 중심으로 3x3 안에서만 기동 가능',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            localMovement: true,
            initialPosition: null // 초기 배치 위치 저장
        }
    },
    
    '지휘선': {
        id: '지휘선',
        name: '지휘선',
        size: { width: 2, height: 1 },
        hp: 2,
        maxHp: 2,
        power: 3,
        canMove: true,
        canRotate: false,
        type: '기동형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '기동강화',
            description: '턴 당 두 번의 기동 가능 (양도 및 분할 사용 가능)',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            doubleMovement: true, // 턴당 2회 기동
            movementCount: 0
        }
    },
    
    // 특수형 함선
    '구축함': {
        id: '구축함',
        name: '구축함',
        size: { width: 2, height: 1 },
        hp: 2,
        maxHp: 2,
        power: 2,
        canMove: true,
        canRotate: false,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '기동포격',
            description: '한 턴에 공격과 기동을 모두 한 번씩 사용 가능 (순서 상관없음)',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            moveAndAttack: true // 기동과 공격 동시 사용
        }
    },
    
    '탐지선': {
        id: '탐지선',
        name: '탐지선',
        size: { width: 1, height: 1 },
        hp: 1,
        maxHp: 1,
        power: 2,
        canMove: true,
        canRotate: false,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '레이더',
            description: '탐지선 기준 행/열에 대해 상대방 함선 존재 유무 파악',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            canDetect: true
        }
    },
    
    '간섭정': {
        id: '간섭정',
        name: '간섭정',
        size: { width: 2, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 3,
        canMove: true,
        canRotate: false,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '자기장 유도',
            description: '반경 1칸(12칸) 내 상대방은 50% 확률로 기동/공격 불가능',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        passive: {
            magneticInterference: true // 50% 확률로 기동/공격 차단
        }
    },
    
    '교란선': {
        id: '교란선',
        name: '교란선',
        size: { width: 2, height: 1 },
        hp: 2,
        maxHp: 2,
        power: 3,
        canMove: true,
        canRotate: false,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '정보교란',
            description: '패시브: 상대 함선 종류 공개. 능력: 다음 3턴 모든 공격 피격 판정으로 알림',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            revealEnemyTypes: true, // 패시브
            fakeHitReport: false // 능력 사용 시 3턴간
        }
    },
    
    '해적선': {
        id: '해적선',
        name: '해적선',
        size: { width: 2, height: 1 },
        hp: 2,
        maxHp: 5, // 강탈로 최대 5까지 증가 가능
        power: 3,
        canMove: true,
        canRotate: false,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '강탈',
            description: '일반 공격과 별개. 포격 성공 시 체력 +1, 상대 체력 -1. 실패 시 자신 체력 -1',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            canPlunder: true
        }
    },
    
    '전자전함': {
        id: '전자전함',
        name: '전자전함',
        size: { width: 3, height: 1 },
        hp: 3,
        maxHp: 3,
        power: 4,
        canMove: true,
        canRotate: true,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: 'EMP 펄스',
            description: '상대 맵 3x3 구역에 발동. 해당 구역 함선이 3턴 뒤 50% 확률로 고장',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            canEMP: true
        }
    },
    
    '버뮤다호': {
        id: '버뮤다호',
        name: '버뮤다호',
        size: { width: 3, height: 1 },
        hp: 4,
        maxHp: 4,
        power: 5,
        canMove: true,
        canRotate: true,
        type: '특수형',
        attack: {
            range: 999,
            damage: 1,
            pattern: 'single'
        },
        ability: {
            name: '공간왜곡',
            description: '맵의 양 끝을 서로 연결하여 이동 가능 (상-하 / 좌-우). 배가 분리된 상태로 존재 가능',
            type: 'passive',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            spaceWarp: true, // 맵 끝 연결
            canSplit: true // 분리 가능
        }
    },
    
    '해상공업소': {
        id: '해상공업소',
        name: '해상공업소',
        size: { width: 3, height: 2 }, // ㄷ(U) 형태 기본(가로) 3x2, 총 5칸
        hp: 6,
        maxHp: 6,
        power: 4,
        canMove: false,
        canRotate: true,
        type: '특수형',
        shape: 'u', // ㄷ형태
        attack: {
            range: 0,
            damage: 0,
            pattern: 'none'
        },
        ability: {
            name: '함선수리',
            description: 'ㄷ형태 들어간 부분에 접촉한 함선 체력 +1 또는 체력 한도 +1',
            type: 'active',
            cooldown: 0,
            maxCooldown: 0
        },
        special: {
            noTurnConsumption: true, // 턴 소모 안함
            canRepair: true
        }
    }
};

// 맵 크기별 함선 제한
const MAP_LIMITS = {
    5: { shipCount: 2, maxPower: 6 },
    6: { shipCount: 3, maxPower: 9 },
    7: { shipCount: 3, maxPower: 10 },
    8: { shipCount: 4, maxPower: 12 }
};

// 함선 생성 함수
function createShip(shipId, x, y, rotation = 0, playerId = 1) {
    const shipData = SHIP_DATABASE[shipId];
    if (!shipData) {
        console.error(`함선 데이터를 찾을 수 없습니다: ${shipId}`);
        return null;
    }
    
    const ship = {
        id: `${shipId}_${Date.now()}_${Math.random()}`,
        shipId: shipId,
        name: shipData.name,
        size: { ...shipData.size },
        hp: shipData.hp,
        maxHp: shipData.maxHp,
        power: shipData.power,
        canMove: shipData.canMove,
        canRotate: shipData.canRotate,
        type: shipData.type,
        ability: {
            ...shipData.ability,
            cooldown: shipData.ability.maxCooldown
        },
        attack: { ...shipData.attack },
        position: { x, y },
        rotation: rotation,
        playerId: playerId,
        occupiedCells: [],
        attackCooldown: 0
    };
    
    // 특수 속성 복사
    if (shipData.shape) ship.shape = shipData.shape;
    if (shipData.passive) ship.passive = { ...shipData.passive };
    if (shipData.special) {
        ship.special = { ...shipData.special };
        // 특수 속성 초기화
        if (shipData.special.attackState) ship.special.attackState = null;
        if (shipData.special.initialPosition) ship.special.initialPosition = { x, y };
        if (shipData.special.movementCount !== undefined) ship.special.movementCount = 0;
    }
    
    return ship;
}

// 함선이 차지하는 셀 계산 (특수 형태 포함)
function getShipCells(ship, mapSize) {
    const cells = [];
    const { x, y } = ship.position;
    const { width, height } = ship.size;
    
    // 특수 형태 처리
    if (ship.shape === 'cross') {
        // 크라켄: 십자형태 (5칸)
        cells.push({ x, y }); // 중심
        cells.push({ x: x - 1, y }); // 좌
        cells.push({ x: x + 1, y }); // 우
        cells.push({ x, y: y - 1 }); // 상
        cells.push({ x, y: y + 1 }); // 하
    } else if (ship.shape === 'u') {
        // 해상공업소: ㄷ(U) 모양 (5칸)
        // rotation 0: 가로(3x2)
        // 1 1 1
        // 1 0 1
        // rotation 1: 세로(2x3)
        // 1 1
        // 1 0
        // 1 1
        const rot = ship.rotation % 2; // 0 또는 1만 사용
        const offsets = rot === 0
            ? [
                { dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 },
                { dx: 0, dy: 1 }, { dx: 2, dy: 1 }
              ]
            : [
                { dx: 0, dy: 0 }, { dx: 1, dy: 0 },
                { dx: 0, dy: 1 },
                { dx: 0, dy: 2 }, { dx: 1, dy: 2 }
              ];
        for (const { dx, dy } of offsets) {
            const cellX = x + dx;
            const cellY = y + dy;
            if (cellX >= 0 && cellX < mapSize && cellY >= 0 && cellY < mapSize) {
                cells.push({ x: cellX, y: cellY });
            }
        }
    } else {
        // 일반 형태
        const actualWidth = ship.rotation === 0 ? width : height;
        const actualHeight = ship.rotation === 0 ? height : width;
        
        for (let dy = 0; dy < actualHeight; dy++) {
            for (let dx = 0; dx < actualWidth; dx++) {
                const cellX = x + dx;
                const cellY = y + dy;
                if (cellX >= 0 && cellX < mapSize && cellY >= 0 && cellY < mapSize) {
                    cells.push({ x: cellX, y: cellY });
                }
            }
        }
    }
    
    return cells;
}

// 함선을 문자열로 표현 (디버깅용)
function shipToString(ship) {
    return `${ship.name} (${ship.position.x}, ${ship.position.y}) HP: ${ship.hp}/${ship.maxHp}`;
}

// 모든 함선 데이터 가져오기
function getAllShips() {
    return Object.values(SHIP_DATABASE);
}

// 특수 형태 함선 배치 가능 여부 확인
function canPlaceSpecialShape(ship, map, x, y) {
    if (ship.shape === 'cross') {
        // 십자형태: 중심과 4방향 확인
        const cells = [
            { x, y },
            { x: x - 1, y },
            { x: x + 1, y },
            { x, y: y - 1 },
            { x, y: y + 1 }
        ];
        for (const cell of cells) {
            if (cell.x < 0 || cell.x >= map.size || cell.y < 0 || cell.y >= map.size) {
                return false;
            }
            if (map.getShipAt(cell.x, cell.y)) {
                return false;
            }
        }
        return true;
    } else if (ship.shape === 'u') {
        // ㄷ(U) 모양: 회전 반영하여 정확히 5칸 확인
        const rot = ship.rotation % 2;
        const offsets = rot === 0
            ? [
                { dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: 2, dy: 0 },
                { dx: 0, dy: 1 }, { dx: 2, dy: 1 }
              ]
            : [
                { dx: 0, dy: 0 }, { dx: 1, dy: 0 },
                { dx: 0, dy: 1 },
                { dx: 0, dy: 2 }, { dx: 1, dy: 2 }
              ];
        for (const { dx, dy } of offsets) {
            const cellX = x + dx;
            const cellY = y + dy;
            if (cellX < 0 || cellX >= map.size || cellY < 0 || cellY >= map.size) {
                return false;
            }
            if (map.getShipAt(cellX, cellY)) {
                return false;
            }
        }
        return true;
    }
    return true;
}