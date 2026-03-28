/**
 * 游戏入口模块
 * 负责初始化游戏实例
 */

import { GobangGame } from './game.js';

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    // 创建游戏实例
    const game = new GobangGame('gameBoard', 'status');
});
