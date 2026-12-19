class Piece {
    constructor(ctx) {
        this.ctx = ctx;
        this.spawn();
    }

    spawn() {
        this.typeId = this.randomizeTetrominoType(SHAPES.length - 1);
        this.shape = SHAPES[this.typeId];
        this.color = COLORS[this.typeId];
        this.x = 3;
        this.y = 0;
    }

    draw() {
        this.ctx.fillStyle = this.color;
        this.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value > 0) {
                    this.ctx.fillRect(this.x + x, this.y + y, 1, 1);
                    this.addBevel(this.x + x, this.y + y);
                }
            });
        });
    }

    addBevel(x, y) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fillRect(x, y, 1, 0.15);
        this.ctx.fillRect(x, y, 0.15, 1);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        this.ctx.fillRect(x + 0.85, y, 0.15, 1);
        this.ctx.fillRect(x, y + 0.85, 1, 0.15);
    }

    move(p) {
        this.x = p.x;
        this.y = p.y;
        this.shape = p.shape;
    }

    randomizeTetrominoType(noOfTypes) {
        return Math.floor(Math.random() * noOfTypes + 1);
    }

    // Set position for ghost piece or other manipulations
    setStartingPosition() {
        this.x = 3;
        this.y = 0;
    }

    rotate(p) {
        // Clone the matrix
        let clone = JSON.parse(JSON.stringify(p.shape));

        // Transpose
        for (let y = 0; y < clone.length; ++y) {
            for (let x = 0; x < y; ++x) {
                [clone[x][y], clone[y][x]] = [clone[y][x], clone[x][y]];
            }
        }

        // Reverse rows
        clone.forEach(row => row.reverse());
        return clone;
    }
}
