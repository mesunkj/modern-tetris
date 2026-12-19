class Board {
    constructor(ctx) {
        this.ctx = ctx;
        this.grid = this.getEmptyBoard();
    }

    getEmptyBoard() {
        return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    }

    reset() {
        this.grid = this.getEmptyBoard();
    }

    valid(p) {
        return p.shape.every((row, dy) => {
            return row.every((value, dx) => {
                let x = p.x + dx;
                let y = p.y + dy;
                return (
                    value === 0 ||
                    (this.isInsideWalls(x) && this.isAboveFloor(y) && this.notOccupied(x, y))
                );
            });
        });
    }

    isInsideWalls(x) {
        return x >= 0 && x < COLS;
    }

    isAboveFloor(y) {
        return y < ROWS;
    }

    notOccupied(x, y) {
        return this.grid[y] && this.grid[y][x] === 0;
    }

    freeze(p) {
        p.shape.forEach((row, dy) => {
            row.forEach((value, dx) => {
                if (value > 0) {
                    this.grid[p.y + dy][p.x + dx] = value;
                }
            });
        });
    }

    draw() {
        this.grid.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value > 0) {
                    this.ctx.fillStyle = COLORS[value];
                    this.ctx.fillRect(x, y, 1, 1);
                    this.addBevel(x, y);
                }
            });
        });
    }

    addBevel(x, y) {
        // Simple bevel effect for depth
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(x, y, 1, 0.1); // Top
        this.ctx.fillRect(x, y, 0.1, 1); // Left
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(x + 0.9, y, 0.1, 1); // Right
        this.ctx.fillRect(x, y + 0.9, 1, 0.1); // Bottom
    }

    clearLines() {
        let lines = 0;

        this.grid.forEach((row, y) => {
            // If every value is greater than 0
            if (row.every(value => value > 0)) {
                lines++;
                // Remove the row
                this.grid.splice(y, 1);
                // Add zero filled row at the top
                this.grid.unshift(Array(COLS).fill(0));
            }
        });

        return lines;
    }
}
