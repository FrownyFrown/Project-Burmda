// 좌표 변환 유틸리티

// 열 문자를 숫자로 변환 (A=0, B=1, ..., H=7)
function columnToNumber(column) {
    return column.charCodeAt(0) - 'A'.charCodeAt(0);
}

// 숫자를 열 문자로 변환 (0=A, 1=B, ..., 7=H)
function numberToColumn(num) {
    return String.fromCharCode('A'.charCodeAt(0) + num);
}

// 좌표 문자열을 {x, y} 객체로 변환 (예: "B3" -> {x: 1, y: 2})
function parseCoordinate(coord) {
    if (!coord || coord.length < 2) return null;
    const column = coord[0].toUpperCase();
    const row = parseInt(coord.substring(1)) - 1;
    return {
        x: columnToNumber(column),
        y: row
    };
}

// {x, y} 객체를 좌표 문자열로 변환 (예: {x: 1, y: 2} -> "B3")
function formatCoordinate(x, y) {
    return `${numberToColumn(x)}${y + 1}`;
}

// 맵 클래스
class BattleMap {
    constructor(size, playerId) {
        this.size = size;
        this.playerId = playerId;
        this.ships = [];
        this.grid = []; // 맵 상태 저장
        
        // 그리드 초기화
        for (let y = 0; y < size; y++) {
            this.grid[y] = [];
            for (let x = 0; x < size; x++) {
                this.grid[y][x] = {
                    ship: null,
                    revealed: false, // 적의 경우 탐지 여부
                    hit: false // 공격 받았는지
                };
            }
        }
    }
    
    // 함선 배치
    placeShip(ship) {
        if (!this.canPlaceShip(ship)) {
            return false;
        }
        
        this.ships.push(ship);
        const cells = getShipCells(ship, this.size);
        ship.occupiedCells = cells;
        
        cells.forEach(cell => {
            this.grid[cell.y][cell.x].ship = ship;
        });
        
        return true;
    }
    
    // 함선 배치 가능 여부 확인
    canPlaceShip(ship) {
        const cells = getShipCells(ship, this.size);
        
        // 맵 범위 확인
        for (const cell of cells) {
            if (cell.x < 0 || cell.x >= this.size || cell.y < 0 || cell.y >= this.size) {
                return false;
            }
        }
        
        // 다른 함선과 겹치는지 확인
        for (const cell of cells) {
            if (this.grid[cell.y][cell.x].ship !== null) {
                return false;
            }
        }
        
        return true;
    }
    
    // 함선 제거
    removeShip(shipId) {
        const ship = this.ships.find(s => s.id === shipId);
        if (!ship) return false;
        
        ship.occupiedCells.forEach(cell => {
            this.grid[cell.y][cell.x].ship = null;
        });
        
        this.ships = this.ships.filter(s => s.id !== shipId);
        return true;
    }
    
    // 함선 이동
    moveShip(shipId, newX, newY) {
        const ship = this.ships.find(s => s.id === shipId);
        if (!ship) return false;
        
        // 기존 셀 비우기
        ship.occupiedCells.forEach(cell => {
            this.grid[cell.y][cell.x].ship = null;
        });
        
        // 새 위치로 이동
        ship.position = { x: newX, y: newY };
        const newCells = getShipCells(ship, this.size);
        
        // 이동 가능한지 확인
        for (const cell of newCells) {
            if (cell.x < 0 || cell.x >= this.size || cell.y < 0 || cell.y >= this.size) {
                // 이동 불가 - 원래 위치로 복구
                ship.position = { x: ship.occupiedCells[0].x, y: ship.occupiedCells[0].y };
                ship.occupiedCells.forEach(cell => {
                    this.grid[cell.y][cell.x].ship = ship;
                });
                return false;
            }
            // 다른 함선과 겹치는지 확인 (자기 자신 제외)
            const existingShip = this.grid[cell.y][cell.x].ship;
            if (existingShip && existingShip.id !== ship.id) {
                // 이동 불가 - 원래 위치로 복구
                ship.position = { x: ship.occupiedCells[0].x, y: ship.occupiedCells[0].y };
                ship.occupiedCells.forEach(cell => {
                    this.grid[cell.y][cell.x].ship = ship;
                });
                return false;
            }
        }
        
        // 새 셀에 배치
        ship.occupiedCells = newCells;
        newCells.forEach(cell => {
            this.grid[cell.y][cell.x].ship = ship;
        });
        
        return true;
    }
    
    // 함선 회전
    rotateShip(shipId) {
        const ship = this.ships.find(s => s.id === shipId);
        if (!ship || !ship.canRotate) return false;
        
        // 기존 셀 비우기
        ship.occupiedCells.forEach(cell => {
            this.grid[cell.y][cell.x].ship = null;
        });
        
        // 회전 (0 -> 1, 1 -> 0)
        ship.rotation = ship.rotation === 0 ? 1 : 0;
        const newCells = getShipCells(ship, this.size);
        
        // 회전 가능한지 확인
        for (const cell of newCells) {
            if (cell.x < 0 || cell.x >= this.size || cell.y < 0 || cell.y >= this.size) {
                // 회전 불가 - 원래 상태로 복구
                ship.rotation = ship.rotation === 0 ? 1 : 0;
                ship.occupiedCells.forEach(cell => {
                    this.grid[cell.y][cell.x].ship = ship;
                });
                return false;
            }
            // 다른 함선과 겹치는지 확인
            const existingShip = this.grid[cell.y][cell.x].ship;
            if (existingShip && existingShip.id !== ship.id) {
                // 회전 불가 - 원래 상태로 복구
                ship.rotation = ship.rotation === 0 ? 1 : 0;
                ship.occupiedCells.forEach(cell => {
                    this.grid[cell.y][cell.x].ship = ship;
                });
                return false;
            }
        }
        
        // 새 셀에 배치
        ship.occupiedCells = newCells;
        newCells.forEach(cell => {
            this.grid[cell.y][cell.x].ship = ship;
        });
        
        return true;
    }
    
    // 특정 위치의 함선 가져오기
    getShipAt(x, y) {
        if (x < 0 || x >= this.size || y < 0 || y >= this.size) return null;
        return this.grid[y][x].ship;
    }
    
    // 셀 정보 가져오기
    getCell(x, y) {
        if (x < 0 || x >= this.size || y < 0 || y >= this.size) return null;
        return this.grid[y][x];
    }
    
    // 모든 함선 가져오기
    getAllShips() {
        return [...this.ships];
    }
    
    // 살아있는 함선만 가져오기
    getAliveShips() {
        return this.ships.filter(ship => ship.hp > 0);
    }
    
    // 맵 초기화
    clear() {
        this.ships = [];
        for (let y = 0; y < this.size; y++) {
            for (let x = 0; x < this.size; x++) {
                this.grid[y][x] = {
                    ship: null,
                    revealed: false,
                    hit: false
                };
            }
        }
    }
}
