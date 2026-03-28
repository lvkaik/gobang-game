/**
 * 五子棋游戏核心模块
 * 实现棋盘绘制、棋子放置、胜负判定等功能
 */

// 游戏常量配置
const BOARD_SIZE = 15;  // 棋盘大小（15x15）
const CELL_SIZE = 40;   // 每格像素大小
const PIECE_RADIUS = 18;  // 棋子半径

// 棋子颜色枚举
enum PieceColor {
    Black = '#000000',  // 黑棋
    White = '#ffffff'    // 白棋
}

// 棋盘单元格状态
type CellState = PieceColor | null;

// 游戏状态管理类
class GobangGame {
    // 私有属性：棋盘二维数组
    private board: CellState[][];
    // 私有属性：当前回合棋子颜色
    private currentPiece: PieceColor;
    // 私有属性：游戏是否结束
    private gameOver: boolean;
    // 私有属性：画布元素
    private canvas: HTMLCanvasElement;
    // 私有属性：画布上下文
    private ctx: CanvasRenderingContext2D;
    // 私有属性：状态显示元素
    private statusElement: HTMLParagraphElement;
    // 私有属性：悔棋历史记录（每步棋的位置和颜色）
    private moveHistory: { row: number; col: number; color: PieceColor }[];

    /**
     * 构造函数：初始化游戏
     * @param canvasId 画布元素ID
     * @param statusId 状态显示元素ID
     */
    constructor(canvasId: string, statusId: string) {
        // 获取画布元素并设置尺寸
        this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
        this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;
        // 获取状态显示元素
        this.statusElement = document.getElementById(statusId) as HTMLParagraphElement;
        // 初始化游戏状态
        this.board = this.createEmptyBoard();
        this.currentPiece = PieceColor.Black;
        this.gameOver = false;
        this.moveHistory = [];
        // 初始化游戏
        this.init();
    }

    /**
     * 创建空棋盘
     * @returns 初始化为null的二维数组
     */
    private createEmptyBoard(): CellState[][] {
        const board: CellState[][] = [];
        for (let i = 0; i < BOARD_SIZE; i++) {
            board.push(new Array(BOARD_SIZE).fill(null));
        }
        return board;
    }

    /**
     * 初始化游戏
     * 绑定事件监听并绘制初始棋盘
     */
    private init(): void {
        // 绑定点击事件
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        // 绑定重新开始按钮
        const restartBtn = document.getElementById('restartBtn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => this.restart());
        }
        // 绘制初始棋盘
        this.drawBoard();
    }

    /**
     * 绘制棋盘
     * 绘制15x15的网格线
     */
    private drawBoard(): void {
        const { ctx, canvas } = this;
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // 设置线条样式
        ctx.strokeStyle = '#8b7355';
        ctx.lineWidth = 1;

        // 绘制横线
        for (let i = 0; i < BOARD_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(CELL_SIZE / 2, CELL_SIZE / 2 + i * CELL_SIZE);
            ctx.lineTo(CELL_SIZE / 2 + (BOARD_SIZE - 1) * CELL_SIZE, CELL_SIZE / 2 + i * CELL_SIZE);
            ctx.stroke();
        }

        // 绘制竖线
        for (let i = 0; i < BOARD_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(CELL_SIZE / 2 + i * CELL_SIZE, CELL_SIZE / 2);
            ctx.lineTo(CELL_SIZE / 2 + i * CELL_SIZE, CELL_SIZE / 2 + (BOARD_SIZE - 1) * CELL_SIZE);
            ctx.stroke();
        }

        // 绘制天元和星位标记点
        const starPoints = [
            [3, 3], [3, 11], [7, 7], [11, 3], [11, 11]
        ];
        starPoints.forEach(([x, y]) => {
            ctx.fillStyle = '#8b7355';
            ctx.beginPath();
            ctx.arc(
                CELL_SIZE / 2 + x * CELL_SIZE,
                CELL_SIZE / 2 + y * CELL_SIZE,
                4,
                0,
                Math.PI * 2
            );
            ctx.fill();
        });
    }

    /**
     * 处理鼠标点击事件
     * @param event 鼠标事件对象
     */
    private handleClick(event: MouseEvent): void {
        // 游戏结束时忽略点击
        if (this.gameOver) return;

        // 计算点击位置对应的棋盘坐标
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const col = Math.round((x - CELL_SIZE / 2) / CELL_SIZE);
        const row = Math.round((y - CELL_SIZE / 2) / CELL_SIZE);

        // 验证坐标有效性
        if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) return;
        // 验证该位置是否已有棋子
        if (this.board[row][col] !== null) return;

        // 放置棋子
        this.placePiece(row, col);
    }

    /**
     * 在指定位置放置棋子
     * @param row 行索引
     * @param col 列索引
     */
    private placePiece(row: number, col: number): void {
        // 更新棋盘状态
        this.board[row][col] = this.currentPiece;
        // 记录到历史记录
        this.moveHistory.push({ row, col, color: this.currentPiece });
        // 绘制棋子
        this.drawPiece(row, col, this.currentPiece);

        // 检查是否获胜
        if (this.checkWin(row, col)) {
            this.gameOver = true;
            this.statusElement.textContent = `${this.currentPiece === PieceColor.Black ? '黑棋' : '白棋'}获胜！`;
            return;
        }

        // 检查是否和棋（棋盘下满）
        if (this.isBoardFull()) {
            this.gameOver = true;
            this.statusElement.textContent = '和棋！';
            return;
        }

        // 切换回合
        this.currentPiece = this.currentPiece === PieceColor.Black ? PieceColor.White : PieceColor.Black;
        this.statusElement.textContent = `${this.currentPiece === PieceColor.Black ? '黑棋' : '白棋'}回合`;

        // 如果是白棋（AI），自动下棋
        if (this.currentPiece === PieceColor.White && !this.gameOver) {
            setTimeout(() => this.aiMove(), 500);
        }
    }

    /**
     * AI 自动下棋
     * 策略：优先赢棋 > 防守 > 评估位置价值
     */
    private aiMove(): void {
        const move = this.findBestMove();
        if (move) {
            this.placePiece(move.row, move.col);
        }
    }

    /**
     * 寻找最佳下棋位置
     * @returns 最佳位置的行列坐标
     */
    private findBestMove(): { row: number; col: number } | null {
        // 1. 先检查是否能赢
        const winMove = this.findWinningMove(PieceColor.White);
        if (winMove) return winMove;

        // 2. 检查是否需要防守（对手即将赢）
        const blockMove = this.findWinningMove(PieceColor.Black);
        if (blockMove) return blockMove;

        // 3. 评估所有空位，选择最有价值的位置
        let bestScore = -Infinity;
        let bestMove: { row: number; col: number } | null = null;

        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE; col++) {
                if (this.board[row][col] === null) {
                    const score = this.evaluatePosition(row, col);
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = { row, col };
                    }
                }
            }
        }
        return bestMove;
    }

    /**
     * 寻找能获胜的位置
     * @param color 要检查的棋子颜色
     * @returns 能获胜的位置或 null
     */
    private findWinningMove(color: PieceColor): { row: number; col: number } | null {
        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE; col++) {
                if (this.board[row][col] === null) {
                    // 模拟落子
                    this.board[row][col] = color;
                    const isWin = this.checkWinAt(row, col, color);
                    // 撤销模拟
                    this.board[row][col] = null;
                    if (isWin) {
                        return { row, col };
                    }
                }
            }
        }
        return null;
    }

    /**
     * 在指定位置检查是否获胜（不依赖 currentPiece）
     * @param row 行索引
     * @param col 列索引
     * @param color 棋子颜色
     * @returns 是否获胜
     */
    private checkWinAt(row: number, col: number, color: PieceColor): boolean {
        const directions = [
            [0, 1],   // 水平方向
            [1, 0],   // 垂直方向
            [1, 1],   // 主对角线方向
            [1, -1]   // 副对角线方向
        ];

        for (const [dx, dy] of directions) {
            let count = 1;
            count += this.countPiecesAt(row, col, dx, dy, color);
            count += this.countPiecesAt(row, col, -dx, -dy, color);
            if (count >= 5) return true;
        }
        return false;
    }

    /**
     * 统计指定方向上的连续棋子数（给定颜色）
     */
    private countPiecesAt(startRow: number, startCol: number, dx: number, dy: number, color: PieceColor): number {
        let count = 0;
        let row = startRow + dx;
        let col = startCol + dy;

        while (
            row >= 0 && row < BOARD_SIZE &&
            col >= 0 && col < BOARD_SIZE &&
            this.board[row][col] === color
        ) {
            count++;
            row += dx;
            col += dy;
        }
        return count;
    }

    /**
     * 评估某个位置的价值
     * @param row 行索引
     * @param col 列索引
     * @returns 位置评分
     */
    private evaluatePosition(row: number, col: number): number {
        let score = 0;
        const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

        for (const [dx, dy] of directions) {
            // 评估白棋（进攻）
            score += this.evaluateDirection(row, col, dx, dy, PieceColor.White);
            // 评估黑棋（防守）
            score += this.evaluateDirection(row, col, dx, dy, PieceColor.Black);
        }

        // 中心位置加分
        const center = Math.floor(BOARD_SIZE / 2);
        const distanceToCenter = Math.abs(row - center) + Math.abs(col - center);
        score += (BOARD_SIZE - distanceToCenter);

        return score;
    }

    /**
     * 评估某个方向上的位置价值
     * 评估在 (row, col) 位置放置 color 棋子后的连子情况
     */
    private evaluateDirection(row: number, col: number, dx: number, dy: number, color: PieceColor): number {
        let count = 1;      // 连续棋子数（包含放置的棋子本身）
        let openEnds = 0;   // 开放端数量

        // 检查反向（dx, dy 的负方向）是否有开放端
        // 如果起始位置相邻格是空的，说明这个方向是开放端
        let prevR = row - dx;
        let prevC = col - dy;
        if (prevR >= 0 && prevR < BOARD_SIZE && prevC >= 0 && prevC < BOARD_SIZE && this.board[prevR][prevC] === null) {
            openEnds++;
        }

        // 正向统计连续同色棋子（从相邻格开始）
        let r = row + dx;
        let c = col + dy;
        while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && this.board[r][c] === color) {
            count++;
            r += dx;
            c += dy;
        }
        // 检查正向末尾是否为空（开放端）
        if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && this.board[r][c] === null) {
            openEnds++;
        }

        // 反向统计连续同色棋子（从相邻格开始）
        r = row - dx;
        c = col - dy;
        while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && this.board[r][c] === color) {
            count++;
            r -= dx;
            c -= dy;
        }
        // 注意：反向的 openEnds 已经在开始时检查了

        // 根据连子数和开放端评分
        if (count >= 5) return 100000;  // 五子连珠（最高优先级）
        if (count === 4 && openEnds >= 1) return 10000;  // 活四/冲四
        if (count === 3 && openEnds === 2) return 1000;  // 活三
        if (count === 3 && openEnds === 1) return 100;   // 眠三
        if (count === 2 && openEnds === 2) return 50;    // 活二
        if (count === 2 && openEnds === 1) return 10;   // 眠二
        if (count === 1 && openEnds === 2) return 5;      // 活一

        return count;
    }

    /**
     * 绘制棋子
     * @param row 行索引
     * @param col 列索引
     * @param color 棋子颜色
     */
    private drawPiece(row: number, col: number, color: PieceColor): void {
        const { ctx } = this;
        const centerX = CELL_SIZE / 2 + col * CELL_SIZE;
        const centerY = CELL_SIZE / 2 + row * CELL_SIZE;

        // 绘制棋子阴影
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.arc(centerX + 2, centerY + 2, PIECE_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        // 绘制棋子主体
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(centerX, centerY, PIECE_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        // 绘制棋子高光效果 - 使用渐变增加层次感
        if (color === PieceColor.Black) {
            // 黑棋：使用较暗的高光，增加对比度
            ctx.fillStyle = 'rgba(80, 80, 80, 0.4)';
        } else {
            // 白棋：使用较浅的阴影，避免对比度过强
            ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        }
        ctx.beginPath();
        ctx.arc(centerX - 5, centerY - 5, PIECE_RADIUS / 3, 0, Math.PI * 2);
        ctx.fill();

        // 添加额外的高光点使棋子更有立体感
        if (color === PieceColor.Black) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        }
        ctx.beginPath();
        ctx.arc(centerX - 6, centerY - 6, PIECE_RADIUS / 5, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 检查是否获胜
     * 检测八个方向上是否有五子连珠
     * @param row 当前棋子行索引
     * @param col 当前棋子列索引
     * @returns 是否获胜
     */
    private checkWin(row: number, col: number): boolean {
        return this.checkWinAt(row, col, this.currentPiece);
    }

    /**
     * 统计指定方向上的连续棋子数
     * @param startRow 起始行
     * @param startCol 起始列
     * @param dx 行方向增量
     * @param dy 列方向增量
     * @param color 棋子颜色
     * @returns 连续棋子数量
     */
    private countPieces(startRow: number, startCol: number, dx: number, dy: number, color: PieceColor): number {
        return this.countPiecesAt(startRow, startCol, dx, dy, color);
    }

    /**
     * 重新开始游戏
     * 重置所有状态并绘制空棋盘
     */
    private restart(): void {
        this.board = this.createEmptyBoard();
        this.currentPiece = PieceColor.Black;
        this.gameOver = false;
        this.moveHistory = [];
        this.statusElement.textContent = '黑棋先行';
        this.drawBoard();
    }

    /**
     * 检查棋盘是否已下满
     * @returns 棋盘是否已满
     */
    private isBoardFull(): boolean {
        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE; col++) {
                if (this.board[row][col] === null) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * 悔棋功能
     * 撤销最近的一步棋（如果是 AI 回合，则撤销 AI 和玩家的两步棋）
     * @returns 是否成功悔棋
     */
    public undo(): boolean {
        // 游戏未开始或已结束，无法悔棋
        if (this.gameOver || this.moveHistory.length === 0) {
            return false;
        }

        // 如果当前是 AI 回合（白棋），先撤销 AI 的棋
        if (this.currentPiece === PieceColor.White) {
            if (this.moveHistory.length < 2) {
                return false;
            }
            // 撤销 AI 的棋
            const aiMove = this.moveHistory.pop()!;
            this.board[aiMove.row][aiMove.col] = null;
            // 撤销玩家的棋
            const playerMove = this.moveHistory.pop()!;
            this.board[playerMove.row][playerMove.col] = null;
            this.currentPiece = PieceColor.Black;
        } else {
            // 当前是玩家回合（黑棋），只撤销玩家的棋
            const playerMove = this.moveHistory.pop()!;
            this.board[playerMove.row][playerMove.col] = null;
        }

        // 重新绘制棋盘
        this.drawBoard();
        // 绘制剩余的棋子
        for (const move of this.moveHistory) {
            this.drawPiece(move.row, move.col, move.color);
        }

        // 更新状态
        this.gameOver = false;
        this.statusElement.textContent = `${this.currentPiece === PieceColor.Black ? '黑棋' : '白棋'}回合`;
        return true;
    }
}

// 导出游戏类
export { GobangGame, PieceColor, BOARD_SIZE, CELL_SIZE };
